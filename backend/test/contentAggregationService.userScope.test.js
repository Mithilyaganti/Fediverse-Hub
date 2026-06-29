'use strict';

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const ContentAggregationService = require('../src/services/contentAggregationService');

const serviceSource = fs.readFileSync(
    path.resolve(__dirname, '../src/services/contentAggregationService.js'),
    'utf8'
);

const INSTANCE_URL = 'https://mastodon.social';
const SHARED_POST_ID = 'shared_post_across_users';

function buildNormalizedPost(originalId, suffix = '') {
    return {
        original_id: originalId,
        platform: 'mastodon',
        instance_url: INSTANCE_URL,
        author_username: `author${suffix}`,
        author_display_name: `Author ${suffix}`,
        author_avatar_url: 'https://example.com/avatar.png',
        content: `Post content ${originalId}`,
        content_html: `<p>Post content ${originalId}</p>`,
        url: `${INSTANCE_URL}/@author${suffix}/${originalId}`,
        in_reply_to_id: null,
        reblog_of_id: null,
        media_attachments: JSON.stringify([]),
        tags: JSON.stringify(['fediverse']),
        mentions: JSON.stringify([]),
        visibility: 'public',
        sensitive: false,
        spoiler_text: '',
        replies_count: 0,
        reblogs_count: 0,
        favourites_count: 0,
        published_at: new Date()
    };
}

async function createTestUser(pool, label) {
    const passwordHash = await bcrypt.hash('testpass123', 4);
    const result = await pool.query(
        `INSERT INTO users (email, password_hash)
         VALUES ($1, $2)
         RETURNING id`,
        [`${label}-${Date.now()}-${Math.random().toString(16).slice(2)}@test.local`, passwordHash]
    );
    return result.rows[0].id;
}

async function createMastodonConnection(pool, userId, remoteUserId) {
    await pool.query(
        `INSERT INTO user_servers (user_id, platform, instance_url, remote_user_id, access_token)
         VALUES ($1, 'mastodon', $2, $3, $4)`,
        [userId, INSTANCE_URL, remoteUserId, `fake_token_for_testing_${remoteUserId}`]
    );
}

describe('contentAggregationService user scope (source)', () => {
    it('joins cached posts through user_posts instead of instance-only user_servers', () => {
        const getUserCachedPostsSource = serviceSource.slice(
            serviceSource.indexOf('async getUserCachedPosts'),
            serviceSource.indexOf('async getUserPostsStats')
        );
        const getUserPostsStatsSource = serviceSource.slice(
            serviceSource.indexOf('async getUserPostsStats'),
            serviceSource.indexOf('async getCachedPosts')
        );

        assert.match(getUserCachedPostsSource, /INNER JOIN user_posts up ON p\.id = up\.post_id/);
        assert.match(getUserPostsStatsSource, /INNER JOIN user_posts up ON p\.id = up\.post_id/);
        assert.doesNotMatch(getUserCachedPostsSource, /ON p\.instance_url = us\.instance_url/);
        assert.doesNotMatch(getUserPostsStatsSource, /ON p\.instance_url = us\.instance_url/);
    });

    it('stores ingested posts for the account owner in one transaction', () => {
        const fetchSource = serviceSource.slice(
            serviceSource.indexOf('async fetchPostsFromAccount'),
            serviceSource.indexOf('async generateMockPostsForTestAccount')
        );
        const storePostForUserSource = serviceSource.slice(
            serviceSource.indexOf('async storePostForUser'),
            serviceSource.indexOf('async getMastodonAccounts')
        );

        assert.match(fetchSource, /storePostForUser\(normalized, account\.user_id\)/);
        assert.match(storePostForUserSource, /await client\.query\('BEGIN'\)/);
        assert.match(storePostForUserSource, /await client\.query\('COMMIT'\)/);
        assert.match(storePostForUserSource, /await client\.query\('ROLLBACK'\)/);
    });
});

describe('contentAggregationService user-scoped timeline', () => {
    let pool;
    let service;
    let dbUnavailable = false;
    const createdUserIds = [];

    before(async () => {
        if (!process.env.DATABASE_URL) {
            dbUnavailable = true;
            return;
        }

        pool = new Pool({ connectionString: process.env.DATABASE_URL });
        service = new ContentAggregationService();

        const schema = fs.readFileSync(
            path.resolve(__dirname, '../src/database/schema.sql'),
            'utf8'
        );

        try {
            await pool.query(schema);
        } catch (error) {
            dbUnavailable = true;
            await pool.end();
            pool = null;
        }
    });

    after(async () => {
        if (dbUnavailable || !pool) {
            return;
        }

        if (createdUserIds.length > 0) {
            await pool.query('DELETE FROM user_posts WHERE user_id = ANY($1::uuid[])', [createdUserIds]);
            await pool.query('DELETE FROM user_servers WHERE user_id = ANY($1::uuid[])', [createdUserIds]);
            await pool.query('DELETE FROM users WHERE id = ANY($1::uuid[])', [createdUserIds]);
        }

        await pool.query(
            `DELETE FROM posts
             WHERE original_id LIKE 'stats_a_only_%'
                OR original_id LIKE 'stats_b_only_%'
                OR original_id LIKE 'mock_%'
                OR original_id = $1`,
            [SHARED_POST_ID]
        );
        await pool.end();
    });

    it('ingests via fetchPostsFromAccount and returns disjoint timelines on same instance', async (t) => {
        if (dbUnavailable) {
            t.skip('DATABASE_URL not configured or database unavailable');
            return;
        }

        const userAId = await createTestUser(pool, 'user-a');
        const userBId = await createTestUser(pool, 'user-b');
        createdUserIds.push(userAId, userBId);

        await createMastodonConnection(pool, userAId, 'user_a_remote');
        await createMastodonConnection(pool, userBId, 'user_b_remote');

        const accountA = {
            user_id: userAId,
            platform: 'mastodon',
            instance_url: INSTANCE_URL,
            remote_user_id: 'user_a_remote',
            access_token: 'fake_token_for_testing_user_a_remote'
        };

        const ingestResult = await service.fetchPostsFromAccount(accountA, { limit: 5 });
        assert.ok(ingestResult.stored > 0, 'expected mock ingestion to store posts');

        const userAFeed = await service.getUserCachedPosts(userAId, { limit: 20, offset: 0 });
        const userBFeed = await service.getUserCachedPosts(userBId, { limit: 20, offset: 0 });

        assert.strictEqual(userAFeed.total, ingestResult.stored);
        assert.strictEqual(userAFeed.posts.length, ingestResult.stored);
        assert.strictEqual(userBFeed.total, 0);
        assert.strictEqual(userBFeed.posts.length, 0);
    });

    it('shares one posts row when both users ingest the same public post', async (t) => {
        if (dbUnavailable) {
            t.skip('DATABASE_URL not configured or database unavailable');
            return;
        }

        const userAId = await createTestUser(pool, 'shared-a');
        const userBId = await createTestUser(pool, 'shared-b');
        createdUserIds.push(userAId, userBId);

        await createMastodonConnection(pool, userAId, 'shared_a_remote');
        await createMastodonConnection(pool, userBId, 'shared_b_remote');

        const normalized = buildNormalizedPost(SHARED_POST_ID, '_shared');

        const storedForA = await service.storePostForUser(normalized, userAId);
        const storedForB = await service.storePostForUser(normalized, userBId);

        assert.strictEqual(storedForA.id, storedForB.id);

        const postCount = await pool.query(
            `SELECT COUNT(*)::int AS count
             FROM posts
             WHERE original_id = $1 AND platform = 'mastodon' AND instance_url = $2`,
            [SHARED_POST_ID, INSTANCE_URL]
        );
        const junctionCount = await pool.query(
            `SELECT COUNT(*)::int AS count
             FROM user_posts
             WHERE post_id = $1`,
            [storedForA.id]
        );

        const userAFeed = await service.getUserCachedPosts(userAId, {
            limit: 1,
            offset: 0,
            postId: storedForA.id
        });
        const userBFeed = await service.getUserCachedPosts(userBId, {
            limit: 1,
            offset: 0,
            postId: storedForA.id
        });

        assert.strictEqual(postCount.rows[0].count, 1);
        assert.strictEqual(junctionCount.rows[0].count, 2);
        assert.strictEqual(userAFeed.posts.length, 1);
        assert.strictEqual(userBFeed.posts.length, 1);
    });

    it('scopes stats to the requesting user only', async (t) => {
        if (dbUnavailable) {
            t.skip('DATABASE_URL not configured or database unavailable');
            return;
        }

        const userAId = await createTestUser(pool, 'stats-a');
        const userBId = await createTestUser(pool, 'stats-b');
        createdUserIds.push(userAId, userBId);

        await createMastodonConnection(pool, userAId, 'stats_a_remote');
        await createMastodonConnection(pool, userBId, 'stats_b_remote');

        for (let i = 0; i < 3; i++) {
            await service.storePostForUser(buildNormalizedPost(`stats_a_only_${i}`, '_a'), userAId);
        }
        await service.storePostForUser(buildNormalizedPost('stats_b_only_0', '_b'), userBId);

        const statsA = await service.getUserPostsStats(userAId);
        const statsB = await service.getUserPostsStats(userBId);

        assert.strictEqual(statsA.total_posts, 3);
        assert.strictEqual(statsB.total_posts, 1);
        assert.strictEqual(statsA.posts_by_platform.mastodon, 3);
        assert.strictEqual(statsB.posts_by_platform.mastodon, 1);
    });

    it('rolls back junction insert when store fails inside storePostForUser', async (t) => {
        if (dbUnavailable) {
            t.skip('DATABASE_URL not configured or database unavailable');
            return;
        }

        const userId = await createTestUser(pool, 'rollback-user');
        createdUserIds.push(userId);
        await createMastodonConnection(pool, userId, 'rollback_remote');

        const invalidPost = buildNormalizedPost('rollback_invalid_post', '_rb');
        delete invalidPost.content;

        await assert.rejects(
            () => service.storePostForUser(invalidPost, userId),
            (error) => error !== null
        );

        const junctionCount = await pool.query(
            'SELECT COUNT(*)::int AS count FROM user_posts WHERE user_id = $1',
            [userId]
        );
        const postCount = await pool.query(
            `SELECT COUNT(*)::int AS count
             FROM posts
             WHERE original_id = 'rollback_invalid_post'`,
            []
        );

        assert.strictEqual(junctionCount.rows[0].count, 0);
        assert.strictEqual(postCount.rows[0].count, 0);
    });
});