# Issue 07 — Reliable feed refresh with job polling

| Field | Value |
|-------|-------|
| **Parent plan** | `docs/plans/2026-06-30-001-fix-fedistream-remediation-plan.md` |
| **Source unit** | U7 |
| **Type** | fix |
| **Tier** | T2 |
| **Priority** | P1 |
| **Confidence** | high |
| **AFK** | ✅ Yes |
| **Blockers** | Issue 01 |

## What to build

After refresh, wait for background job completion before reloading timeline so users see new posts.

## Acceptance criteria

- [ ] `GET /api/feed/refresh/status/:jobId` returns job state (waiting/active/completed/failed) + result
- [ ] `Feed.tsx` polls after `refreshFeed()` until complete or timeout (30s)
- [ ] User sees loading state during poll; error if job fails
- [ ] `MastodonOAuthSuccess.tsx` uses same pattern or honest messaging
- [ ] Queue unavailable shows clear error, does not infinite-spin

## Test expectations

- Mock queue job lifecycle in controller test
- Frontend: no immediate empty reload before job completes

## Agent brief

1. Expose BullMQ job lookup in `queueService` if not present.
2. Add status endpoint in `feedController`.
3. Implement `pollRefreshJob(jobId)` in `api.ts`.
4. Update `handleRefresh` sequence: queue → poll → loadPosts.

## Verification

Connect account → Refresh Feed → posts appear without second manual refresh.