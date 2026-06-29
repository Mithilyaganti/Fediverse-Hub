export interface PostData {
  id: string;
  author: string;
  content: string;
  timestamp: string;
  votes: number;
  userVote?: 'up' | 'down' | null;
  commentsCount: number;
  platform: string;
  url?: string;
  reblogsCount?: number;
}

export interface TimelinePost {
  id: string;
  platform: string;
  instance_url: string;
  original_id: string;
  author_username: string;
  author_display_name: string;
  author_avatar: string | null;
  content: string;
  content_html: string;
  created_at: string;
  url: string;
  replies_count: number;
  reblogs_count: number;
  favourites_count: number;
  visibility: string;
}
