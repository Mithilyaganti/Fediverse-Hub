# Issue 03 — Local nested comments end-to-end

| Field | Value |
|-------|-------|
| **Parent plan** | `docs/plans/2026-06-30-001-fix-fedistream-remediation-plan.md` |
| **Source unit** | U3 |
| **Type** | feat |
| **Tier** | T2 |
| **Priority** | P1 |
| **Confidence** | high |
| **AFK** | ✅ Yes |
| **Blockers** | Issue 01 |

## What to build

Replace mock comment generator with real local threaded comments stored in PostgreSQL.

## Acceptance criteria

- [ ] `GET /api/feed/posts/:postId/comments` returns nested comment tree (auth required)
- [ ] `POST /api/feed/posts/:postId/comments` creates comment with optional `parentCommentId`
- [ ] Post access denied if post not in user's scoped feed
- [ ] `CommentSection.tsx` fetches from API — no `fetchComments` mock
- [ ] Comments stable across page reload (same IDs, same content)

## Test expectations

- `backend/test/comments.test.js` — create, nest, unauthorized 404
- Remove all `Math.random` comment generation from frontend

## Agent brief

1. New `commentsController.js` with get/create handlers.
2. Mount routes on feed router or dedicated comments router.
3. Build tree from flat rows ordered by `created_at`.
4. Add `apiClient.getComments`, `apiClient.createComment`.
5. Map API shape to existing `CommentData` interface.

## Verification

Post comment on `/post/:id/comments` → reload → comment still visible.