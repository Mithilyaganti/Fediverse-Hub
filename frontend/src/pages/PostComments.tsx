import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Post } from '@/components/Post';
import { CommentSection } from '@/components/CommentSection';
import { ReplyForm } from '@/components/ReplyForm';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { apiClient } from '@/lib/api';
import { mapTimelinePost } from '@/lib/feed';
import type { PostData } from '@/types/post';

const PostComments = () => {
  const { postId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [post, setPost] = useState<PostData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!postId || authLoading) return;

    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    setLoading(true);
    apiClient.getPost(postId)
      .then(response => setPost(mapTimelinePost(response.post)))
      .catch(err => setError(err instanceof Error ? err.message : 'Failed to load post'))
      .finally(() => setLoading(false));
  }, [postId, isAuthenticated, authLoading]);

  if (!postId) {
    return <div>Post not found</div>;
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background flex justify-center items-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-2xl mx-auto p-4">
          <Card className="p-8 text-center space-y-4">
            <p className="text-muted-foreground">Sign in to view this post.</p>
            <Button onClick={() => navigate('/login')}>Sign In</Button>
          </Card>
        </div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-2xl mx-auto p-4">
          <Card className="p-8 text-center space-y-4">
            <h1 className="text-xl font-semibold text-foreground">Post not found</h1>
            <p className="text-muted-foreground">{error || 'This post is not in your feed sources.'}</p>
            <Button variant="outline" onClick={() => navigate('/')}>Back to Feed</Button>
          </Card>
        </div>
      </div>
    );
  }

  const handleReply = (content: string) => {
    console.log(`Reply to post ${postId}: ${content}`);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-2xl mx-auto px-4 py-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(-1)}
            className="flex items-center space-x-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Feed</span>
          </Button>
        </div>
      </div>

      <div className="max-w-2xl mx-auto p-4 space-y-6">
        <Post post={post} showCommentsInline={true} />

        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-foreground">Reply to this post</h3>
          <ReplyForm postId={postId} onReply={handleReply} />
        </div>

        <div className="border-t pt-6">
          <h2 className="text-lg font-semibold mb-4 text-foreground">Comments</h2>
          <CommentSection postId={postId} />
        </div>
      </div>
    </div>
  );
};

export default PostComments;
