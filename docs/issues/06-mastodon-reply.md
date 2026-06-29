# Issue 06 — Mastodon reply proxy end-to-end

| Field | Value |
|-------|-------|
| **Parent plan** | `docs/plans/2026-06-30-001-fix-fedistream-remediation-plan.md` |
| **Source unit** | U6 |
| **Type** | feat |
| **Tier** | T2 |
| **Priority** | P1 |
| **Confidence** | medium |
| **AFK** | ⚠️ HITL for live Mastodon verification |
| **Blockers** | Issue 01, Issue 05 (shared controller) |

## What to build

Send replies to Mastodon from `PostComments` reply form.

## Acceptance criteria

- [ ] `POST /api/feed/posts/:postId/reply` with `{ content }` calls `replyToStatus`
- [ ] Validates content length consistent with `ReplyForm` (280 chars)
- [ ] Success clears form and shows confirmation
- [ ] Errors surface to user (token, scope, network)
- [ ] `handleReply` no longer uses `console.log`

## Test expectations

- Unit test with mocked Mastodon client
- HITL: verify reply appears on connected test instance

## Agent brief

1. Add `replyToPost` to `interactionsController.js`.
2. Wire `PostComments` → `apiClient.replyToPost`.
3. Mastodon OAuth scopes already include `write` — document if re-auth needed.

## Verification

Submit reply on real connected account → visible on Mastodon (HITL check).