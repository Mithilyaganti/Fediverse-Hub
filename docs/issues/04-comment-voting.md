# Issue 04 — Local comment voting end-to-end

| Field | Value |
|-------|-------|
| **Parent plan** | `docs/plans/2026-06-30-001-fix-fedistream-remediation-plan.md` |
| **Source unit** | U4 |
| **Type** | feat |
| **Tier** | T2 |
| **Priority** | P1 |
| **Confidence** | high |
| **AFK** | ✅ Yes |
| **Blockers** | Issue 03 |

## What to build

Persist upvote/downvote on local comments using `comment_votes` table.

## Acceptance criteria

- [ ] `POST /api/comments/:commentId/vote` accepts `{ voteType: 'up' | 'down' | 'none' }`
- [ ] Vote upserts per `(user_id, comment_id)` unique constraint
- [ ] Comment score updates correctly on toggle and switch
- [ ] Frontend `handleVote` calls API and updates from response
- [ ] Vote state persists after reload

## Test expectations

- Tests for up → none → down → up transitions
- One user cannot double-count votes

## Agent brief

1. Extend comments controller with vote handler.
2. Verify comment belongs to a post user can access.
3. Update `upvotes`/`downvotes` columns or compute net score — pick one approach, test it.

## Verification

Vote on comment → reload → vote highlight and count unchanged.