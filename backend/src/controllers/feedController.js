const { getMany } = require('../database/queries');
const cacheService = require('../services/cacheService');
const queueService = require('../services/queueService');
const ContentAggregationService = require('../services/contentAggregationService');

const contentAggregationService = new ContentAggregationService();

function formatPostForApi(row) {
    return {
        id: row.id,
        platform: row.platform,
        instance_url: row.instance_url,
        original_id: row.original_id,
        author_username: row.author_username,
        author_display_name: row.author_display_name,
        author_avatar: row.author_avatar_url,
        content: row.content,
        content_html: row.content_html,
        created_at: row.published_at,
        url: row.url,
        replies_count: row.replies_count,
        reblogs_count: row.reblogs_count,
        favourites_count: row.favourites_count,
        media_attachments: row.media_attachments,
        tags: row.tags,
        visibility: row.visibility
    };
}

/**
 * Get user's aggregated timeline feed
 * @route GET /api/feed/timeline
 */
async function getTimeline(req, res) {
    try {
        const userId = req.user.id;
        const { limit = 20, offset = 0, platform } = req.query;

        const limitInt = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
        const offsetInt = Math.max(parseInt(offset, 10) || 0, 0);

        const cacheKey = `timeline:${userId}:${limitInt}:${offsetInt}:${platform || 'all'}`;

        const cachedTimeline = await cacheService.get(cacheKey);
        if (cachedTimeline) {
            cachedTimeline.meta.cache_status = 'cache_hit';
            return res.json(cachedTimeline);
        }

        const { posts, total } = await contentAggregationService.getUserCachedPosts(userId, {
            limit: limitInt,
            offset: offsetInt,
            platform: platform || null
        });

        const connections = await getMany(`
            SELECT DISTINCT platform
            FROM user_servers
            WHERE user_id = $1
        `, [userId]);

        const timelineResponse = {
            posts: posts.map(formatPostForApi),
            pagination: {
                limit: limitInt,
                offset: offsetInt,
                total,
                has_more: offsetInt + posts.length < total
            },
            meta: {
                platforms: connections.map(c => c.platform),
                last_updated: new Date().toISOString(),
                cache_status: 'cache_miss'
            }
        };

        await cacheService.set(cacheKey, timelineResponse, 120);
        res.json(timelineResponse);
    } catch (error) {
        console.error('Error fetching timeline:', error);
        res.status(500).json({
            error: 'Timeline fetch failed',
            message: 'An error occurred while fetching your timeline'
        });
    }
}

/**
 * Get a single post from the user's feed sources
 * @route GET /api/feed/posts/:postId
 */
async function getPost(req, res) {
    try {
        const userId = req.user.id;
        const { postId } = req.params;

        const { posts } = await contentAggregationService.getUserCachedPosts(userId, {
            limit: 1,
            offset: 0,
            postId
        });

        if (posts.length === 0) {
            return res.status(404).json({
                error: 'Post not found',
                message: 'The requested post was not found in your feed sources'
            });
        }

        res.json({ post: formatPostForApi(posts[0]) });
    } catch (error) {
        console.error('Error fetching post:', error);
        res.status(500).json({
            error: 'Post fetch failed',
            message: 'An error occurred while fetching the post'
        });
    }
}

/**
 * Get user's connected platforms and their status
 * @route GET /api/feed/sources
 */
async function getFeedSources(req, res) {
    try {
        const userId = req.user.id;

        const connections = await getMany(`
            SELECT platform, instance_url, remote_user_id, created_at, updated_at
            FROM user_servers 
            WHERE user_id = $1
            ORDER BY created_at DESC
        `, [userId]);

        const sources = connections.reduce((acc, conn) => {
            if (!acc[conn.platform]) {
                acc[conn.platform] = [];
            }
            acc[conn.platform].push({
                instance_url: conn.instance_url,
                remote_user_id: conn.remote_user_id,
                connected_at: conn.created_at,
                last_updated: conn.updated_at,
                status: 'active'
            });
            return acc;
        }, {});

        res.json({
            sources,
            total_connections: connections.length,
            supported_platforms: ['mastodon', 'lemmy', 'peertube'],
            last_sync: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error fetching feed sources:', error);
        res.status(500).json({
            error: 'Sources fetch failed',
            message: 'An error occurred while fetching your feed sources'
        });
    }
}

/**
 * Get feed statistics for the user
 * @route GET /api/feed/stats
 */
async function getFeedStats(req, res) {
    try {
        const userId = req.user.id;
        const stats = await contentAggregationService.getUserPostsStats(userId);
        res.json(stats);
    } catch (error) {
        console.error('Error fetching feed stats:', error);
        res.status(500).json({
            error: 'Stats fetch failed',
            message: 'An error occurred while fetching feed statistics'
        });
    }
}

/**
 * Refresh feed content (trigger background job)
 * @route POST /api/feed/refresh
 */
async function refreshFeed(req, res) {
    try {
        const userId = req.user.id;

        const accounts = await contentAggregationService.getUserMastodonAccounts(userId);
        if (accounts.length === 0) {
            return res.status(400).json({
                error: 'No connected accounts',
                message: 'Connect a Mastodon account before refreshing your feed'
            });
        }

        const job = await queueService.addContentAggregationJob(
            userId,
            'mastodon',
            'fetch-posts',
            { priority: 1 }
        );

        await cacheService.deleteByPrefix(`timeline:${userId}:`);

        res.json({
            message: job
                ? 'Feed refresh queued successfully'
                : 'Feed refresh requested (queue unavailable, try again shortly)',
            user_id: userId,
            status: job ? 'queued' : 'pending',
            job_id: job?.id || null,
            estimated_completion: new Date(Date.now() + 30000).toISOString()
        });
    } catch (error) {
        console.error('Error refreshing feed:', error);
        res.status(500).json({
            error: 'Feed refresh failed',
            message: 'An error occurred while refreshing your feed'
        });
    }
}

module.exports = {
    getTimeline,
    getPost,
    getFeedSources,
    getFeedStats,
    refreshFeed
};
