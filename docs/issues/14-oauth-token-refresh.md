# Issue 14 — OAuth token refresh for Mastodon

| Field | Value |
|-------|-------|
| **Parent plan** | `docs/plans/2026-06-30-001-fix-fedistream-remediation-plan.md` |
| **Source unit** | U14 |
| **Type** | feat |
| **Tier** | T2 |
| **Priority** | P2 |
| **Confidence** | medium |
| **AFK** | ❌ HITL — needs live OAuth refresh behavior |
| **Blockers** | Issue 08 |

## What to build

Automatically refresh expired Mastodon access tokens using stored `refresh_token`.

## Acceptance criteria

- [ ] Before Mastodon API call, check `token_expires_at`
- [ ] If expired and `refresh_token` present, call `/oauth/token` refresh grant
- [ ] Updated tokens persisted to `user_servers`
- [ ] Connection `status` becomes `expired` if refresh fails
- [ ] Content fetch and interactions use shared token refresh helper

## Test expectations

- Unit test with mocked token endpoint
- HITL: expire token on test instance → fetch still works after refresh

## Agent brief

1. Add `ensureValidToken(account)` to `mastodonAuthService` or `mastodonApiClient`.
2. Call from `contentAggregationService` and `interactionsController`.
3. Handle instances that do not issue refresh tokens (null-safe).

## Verification

HITL with instance that supports refresh grants; connection stays `active` after expiry.