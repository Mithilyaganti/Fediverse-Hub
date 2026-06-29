import type { PostData, TimelinePost } from '@/types/post';

export function mapTimelinePost(post: TimelinePost): PostData {
  return {
    id: post.id,
    author: post.author_username,
    content: post.content,
    timestamp: post.created_at,
    votes: post.favourites_count ?? 0,
    commentsCount: post.replies_count ?? 0,
    platform: post.platform,
    url: post.url,
    reblogsCount: post.reblogs_count ?? 0,
  };
}
