# Issue 01 — User-scoped timeline privacy fix

| Field | Value |
|-------|-------|
| **Parent plan** | `docs/plans/2026-06-30-001-fix-fedistream-remediation-plan.md` |
| **Source unit** | U1 |
| **Type** | fix |
| **Tier** | T3 |
| **Priority** | P0 |
| **Confidence** | high |
| **AFK** | ✅ Yes |
| **Blockers** | none |

## What to build

Fix cross-user post leakage: users on the same Mastodon instance must not see each other's ingested home timelines.

## Acceptance criteria

- [ ] `user_posts` junction table exists with `(user_id, post_id)` UNIQUE
- [ ] Every successful ingestion for account A writes junction row for A's `user_id`
- [ ] `GET /api/feed/timeline` returns only posts linked to requesting user
- [ ] `GET /api/feed/posts/:id` and stats endpoints use same scope
- [ ] Integration test: two users, same `instance_url`, different ingestion → disjoint feeds

## Test expectations

- Add `backend/test/contentAggregationService.userScope.test.js`
- Existing `npm test` passes

## Agent brief

1. Extend `schema.sql` with `user_posts` table + indexes.
2. In `contentAggregationService.storePost` flow (or caller `fetchPostsFromAccount`), insert junction after store.
3. Rewrite `getUserCachedPosts` and `getUserPostsStats` joins to use `user_posts`.
4. Do not duplicate `posts` rows per user.
5. Document that pre-fix cached posts need user refresh (no risky backfill guess).

## Verification

```bash
cd backend && npm test
```

Manual: two accounts connect same instance; each refresh; timelines differ.