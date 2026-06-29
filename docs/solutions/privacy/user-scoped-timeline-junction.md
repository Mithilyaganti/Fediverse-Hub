# User-scoped timeline via `user_posts` junction

## Symptom

Two local users connected to the same Mastodon instance saw identical timelines after ingestion — user B could read posts ingested through user A's home timeline.

## Root cause

`getUserCachedPosts` joined `posts` to `user_servers` on `instance_url` + `platform` only. Any user with a connection to an instance inherited every cached post on that instance, regardless of who ingested it.

## Working solution

1. Add `user_posts (user_id, post_id, ingested_at)` with `UNIQUE(user_id, post_id)`.
2. On every successful ingestion, write a junction row for the ingesting account's `user_id` via `storePostForUser(post, userId)` (transactional `storePost` + `linkPostToUser`).
3. Scope all feed reads (`getUserCachedPosts`, `getUserPostsStats`, single-post lookup) through `INNER JOIN user_posts up ON p.id = up.post_id WHERE up.user_id = $1`.
4. Keep global `posts` deduplicated with `UNIQUE(original_id, platform, instance_url)` — shared public posts create one `posts` row and multiple junction rows.
5. Flush `timeline:*` Redis keys on backend startup after privacy-scoping changes to avoid serving stale cross-user cache entries.

## Why it works

Visibility is driven by **who ingested the post**, not which instance they use. The junction table records ingestion provenance at write time; reads never infer scope from instance membership alone.

## Tests / verification

```bash
docker compose up -d postgres   # required for integration tests
cd backend && npm test
```

- `backend/test/contentAggregationService.userScope.test.js`
  - Source tests: join uses `user_posts`, ingestion calls `storePostForUser`
  - Integration: disjoint feeds on same instance, shared-post dedup, scoped stats, transaction rollback

Manual: two accounts on same instance → each refreshes → timelines differ.

## Prevention

- Any new ingestion path must call `storePostForUser`, not bare `storePost`.
- Any new feed/post/stats query must join `user_posts`; never scope by `user_servers.instance_url` alone.
- Post-access checks for comments, likes, replies (issues 03–06) must reuse the same user-scoped post lookup.

## Migration / rollout notes

- `schema.sql` uses `CREATE TABLE IF NOT EXISTS` — existing DBs pick up `user_posts` on next `initializeDatabase()`.
- **No backfill** for pre-fix `posts` rows (intentional). Users must trigger feed refresh to populate junction rows.
- `testDataSeeder` inserts into `posts` only; seeded posts are invisible until linked or re-ingested.

## Related files / docs

| Path | Role |
|------|------|
| `backend/src/database/schema.sql` | `user_posts` table + indexes |
| `backend/src/services/contentAggregationService.js` | `storePostForUser`, scoped queries |
| `backend/src/controllers/feedController.js` | Timeline, post, stats endpoints |
| `backend/src/index.js` | Startup `timeline:*` cache flush |
| `docs/issues/01-user-scoped-timeline.md` | Issue brief |
| `docs/align-notes/2026-06-30-audit-remediation-grilled.md` | Chosen alternative A |

## Search keywords

`user-scoped timeline`, `user_posts`, `cross-user leakage`, `instance_url join`, `feed privacy`, `junction table`, `storePostForUser`, `timeline cache flush`