import type { TimelinePost } from '@/types/post';
import type {
  MastodonCheckInstanceResponse,
  MastodonConnectResponse,
  MastodonConnection,
} from '@/types/mastodon';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

interface TimelineResponse {
  posts: TimelinePost[];
  pagination: {
    limit: number;
    offset: number;
    total: number;
    has_more: boolean;
  };
  meta: {
    platforms: string[];
    last_updated: string;
    cache_status: string;
  };
}

interface FeedSourcesResponse {
  sources: Record<string, Array<{
    instance_url: string;
    remote_user_id: string;
    connected_at: string;
    last_updated: string;
    status: string;
  }>>;
  total_connections: number;
  supported_platforms: string[];
  last_sync: string;
}

interface FeedStatsResponse {
  total_posts: number;
  posts_by_platform: Record<string, number>;
  posts_today: number;
  posts_this_week: number;
  last_fetch: string | null;
  connected_accounts: number;
}

interface RefreshFeedResponse {
  message: string;
  user_id: string;
  status: string;
  job_id: string | null;
  estimated_completion: string;
}

interface LoginResponse {
  message: string;
  token: string;
  user: {
    id: string;
    email: string;
    createdAt: string;
  };
}

interface SignupResponse {
  message: string;
  token: string;
  user: {
    id: string;
    email: string;
    createdAt: string;
  };
}

interface UserResponse {
  user: {
    id: string;
    email: string;
    displayName?: string;
    bio?: string;
    avatarUrl?: string;
    settings?: {
      theme: string;
      language: string;
      notificationsEnabled: boolean;
      emailNotifications: boolean;
    };
    createdAt: string;
    updatedAt: string;
  };
}

class ApiClient {
  private getHeaders(): HeadersInit {
    const token = localStorage.getItem('token');
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    return headers;
  }

  async login(email: string, password: string): Promise<LoginResponse> {
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Login failed');
    }

    return response.json();
  }

  async signup(email: string, password: string, displayName?: string): Promise<SignupResponse> {
    const response = await fetch(`${API_BASE_URL}/api/auth/signup`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ email, password, displayName }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Signup failed');
    }

    return response.json();
  }

  async getCurrentUser(): Promise<UserResponse> {
    const response = await fetch(`${API_BASE_URL}/api/auth/user`, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to get user');
    }

    return response.json();
  }

  async logout(): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/api/auth/logout`, {
      method: 'POST',
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Logout failed');
    }
  }

  async getTimeline(params: { limit?: number; offset?: number; platform?: string } = {}): Promise<TimelineResponse> {
    const searchParams = new URLSearchParams();
    if (params.limit !== undefined) searchParams.set('limit', String(params.limit));
    if (params.offset !== undefined) searchParams.set('offset', String(params.offset));
    if (params.platform) searchParams.set('platform', params.platform);

    const query = searchParams.toString();
    const response = await fetch(`${API_BASE_URL}/api/feed/timeline${query ? `?${query}` : ''}`, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to load feed');
    }

    return response.json();
  }

  async getPost(postId: string): Promise<{ post: TimelinePost }> {
    const response = await fetch(`${API_BASE_URL}/api/feed/posts/${postId}`, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to load post');
    }

    return response.json();
  }

  async getFeedSources(): Promise<FeedSourcesResponse> {
    const response = await fetch(`${API_BASE_URL}/api/feed/sources`, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to load feed sources');
    }

    return response.json();
  }

  async getFeedStats(): Promise<FeedStatsResponse> {
    const response = await fetch(`${API_BASE_URL}/api/feed/stats`, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to load feed stats');
    }

    return response.json();
  }

  async refreshFeed(): Promise<RefreshFeedResponse> {
    const response = await fetch(`${API_BASE_URL}/api/feed/refresh`, {
      method: 'POST',
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to refresh feed');
    }

    return response.json();
  }

  async checkMastodonInstance(instanceUrl: string): Promise<MastodonCheckInstanceResponse> {
    const response = await fetch(`${API_BASE_URL}/api/auth/mastodon/check-instance`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ instanceUrl }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to check instance');
    }

    return response.json();
  }

  async connectMastodon(instanceUrl: string): Promise<MastodonConnectResponse> {
    const response = await fetch(`${API_BASE_URL}/api/auth/mastodon/connect`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ instanceUrl }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to start Mastodon connection');
    }

    return response.json();
  }

  async getMastodonConnections(): Promise<{ connections: MastodonConnection[] }> {
    const response = await fetch(`${API_BASE_URL}/api/auth/mastodon/connections`, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to load connections');
    }

    return response.json();
  }

  async disconnectMastodon(instanceUrl: string): Promise<{ message: string; instanceUrl: string }> {
    const response = await fetch(`${API_BASE_URL}/api/auth/mastodon/disconnect`, {
      method: 'DELETE',
      headers: this.getHeaders(),
      body: JSON.stringify({ instanceUrl }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to disconnect account');
    }

    return response.json();
  }
}

export const apiClient = new ApiClient();
