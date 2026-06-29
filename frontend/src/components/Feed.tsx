import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, LogIn, Globe } from 'lucide-react';
import { Post } from './Post';
import { LoadingSpinner } from './LoadingSpinner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { apiClient } from '@/lib/api';
import { mapTimelinePost } from '@/lib/feed';
import type { PostData } from '@/types/post';

const PAGE_SIZE = 10;

export const Feed = () => {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [posts, setPosts] = useState<PostData[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState('');
  const [connectedAccounts, setConnectedAccounts] = useState(0);
  const observer = useRef<IntersectionObserver | null>(null);
  const loadingRef = useRef(false);

  const loadPosts = useCallback(async (currentOffset: number, replace = false) => {
    if (!isAuthenticated || loadingRef.current) return;

    loadingRef.current = true;
    setLoading(true);
    setError('');

    try {
      const response = await apiClient.getTimeline({
        limit: PAGE_SIZE,
        offset: currentOffset,
      });

      const mappedPosts = response.posts.map(mapTimelinePost);

      setPosts(prev => replace ? mappedPosts : [...prev, ...mappedPosts]);
      setOffset(currentOffset + mappedPosts.length);
      setHasMore(response.pagination.has_more);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load feed');
    } finally {
      setLoading(false);
      loadingRef.current = false;
    }
  }, [isAuthenticated]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError('');

    try {
      await apiClient.refreshFeed();
      setPosts([]);
      setOffset(0);
      setHasMore(true);
      await loadPosts(0, true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to refresh feed');
    } finally {
      setRefreshing(false);
    }
  };

  const loadMorePosts = useCallback(() => {
    loadPosts(offset);
  }, [loadPosts, offset]);

  const lastPostElementRef = useCallback((node: HTMLDivElement | null) => {
    if (loading) return;
    if (observer.current) observer.current.disconnect();
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) {
        loadMorePosts();
      }
    });
    if (node) observer.current.observe(node);
  }, [loading, hasMore, loadMorePosts]);

  useEffect(() => {
    if (!isAuthenticated) return;

    apiClient.getFeedStats()
      .then(stats => setConnectedAccounts(stats.connected_accounts))
      .catch(() => setConnectedAccounts(0));

    setPosts([]);
    setOffset(0);
    setHasMore(true);
    loadPosts(0, true);
  }, [isAuthenticated, loadPosts]);

  if (authLoading) {
    return (
      <div className="flex justify-center py-16">
        <LoadingSpinner />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-2xl mx-auto p-4">
        <Card className="p-8 text-center space-y-4">
          <h2 className="text-xl font-semibold text-foreground">Sign in to view your feed</h2>
          <p className="text-muted-foreground">
            Your aggregated timeline is loaded from connected Fediverse accounts after you log in.
          </p>
          <Button onClick={() => navigate('/login')}>
            <LogIn className="h-4 w-4 mr-2" />
            Sign In
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4 p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {connectedAccounts > 0
            ? `${connectedAccounts} connected account${connectedAccounts === 1 ? '' : 's'}`
            : 'No Fediverse accounts connected yet'}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={refreshing || connectedAccounts === 0}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing...' : 'Refresh Feed'}
        </Button>
      </div>

      {error && (
        <Card className="p-4 text-sm text-destructive bg-destructive/10 border-destructive/20">
          {error}
        </Card>
      )}

      {!loading && posts.length === 0 && !error && (
        <Card className="p-8 text-center space-y-4">
          <h2 className="text-lg font-semibold text-foreground">No posts in your timeline</h2>
          <p className="text-muted-foreground">
            {connectedAccounts === 0
              ? 'Connect a Mastodon account to start aggregating posts into your feed.'
              : 'Click Refresh Feed to fetch the latest posts from your connected accounts.'}
          </p>
          {connectedAccounts === 0 && (
            <Button onClick={() => navigate('/connections')}>
              <Globe className="h-4 w-4 mr-2" />
              Connect Mastodon Account
            </Button>
          )}
        </Card>
      )}

      {posts.map((post, index) => (
        <div
          key={post.id}
          ref={index === posts.length - 1 ? lastPostElementRef : null}
        >
          <Post post={post} />
        </div>
      ))}

      {loading && (
        <div className="flex justify-center py-8">
          <LoadingSpinner />
        </div>
      )}

      {!hasMore && posts.length > 0 && (
        <div className="text-center py-8 text-muted-foreground">
          You've reached the end of the feed!
        </div>
      )}
    </div>
  );
};
