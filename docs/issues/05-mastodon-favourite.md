# Issue 05 — Mastodon favourite (like) proxy end-to-end

| Field | Value |
|-------|-------|
| **Parent plan** | `docs/plans/2026-06-30-001-fix-fedistream-remediation-plan.md` |
| **Source unit** | U5 |
| **Type** | feat |
| **Tier** | T2 |
| **Priority** | P1 |
| **Confidence** | high |
| **AFK** | ✅ Yes |
| **Blockers** | Issue 01 |

## What to build

Wire heart button to Mastodon favourite API for aggregated Mastodon posts.

## Acceptance criteria

- [ ] `POST /api/feed/posts/:postId/favourite` toggles favourite via `mastodonApiClient`
- [ ] Uses correct `original_id` and user's token for `instance_url`
- [ ] Returns updated `favourites_count` and `favourited` boolean
- [ ] Non-Mastodon posts return 400 with clear message
- [ ] `Post.tsx` heart is clickable with loading/disabled state

## Test expectations

- Mock `mastodonApiClient` in `interactions.favourite.test.js`
- Test missing connection → 400

## Agent brief

1. Create `interactionsController.js` with `favouritePost` handler.
2. Reuse user-scoped post lookup from feed controller pattern.
3. Update local `posts.favourites_count` after API success.
4. Add `apiClient.favouritePost(postId)`.

## Verification

Click heart on Mastodon post → count increments → click again → decrements.