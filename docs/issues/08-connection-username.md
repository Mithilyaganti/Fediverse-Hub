# Issue 08 — Connection username display and OAuth storage

| Field | Value |
|-------|-------|
| **Parent plan** | `docs/plans/2026-06-30-001-fix-fedistream-remediation-plan.md` |
| **Source unit** | U8 |
| **Type** | fix |
| **Tier** | T1 |
| **Priority** | P2 |
| **Confidence** | high |
| **AFK** | ✅ Yes |
| **Blockers** | none |

## What to build

Show `@username` on Connections page; store Mastodon username at OAuth callback.

## Acceptance criteria

- [ ] `user_servers.remote_username` column added
- [ ] OAuth callback stores `profile.username` in `remote_username`
- [ ] `GET /api/auth/mastodon/connections` returns `remoteUsername`
- [ ] Connections UI shows `@remoteUsername` not numeric ID
- [ ] Legacy rows without username fall back gracefully

## Test expectations

- Verify OAuth callback SQL includes username (static test or integration)

## Agent brief

1. Schema migration for `remote_username`.
2. Update `mastodonAuthService.handleCallback` INSERT/UPDATE.
3. Map in `getMastodonConnections` and frontend types.

## Verification

Connect Mastodon → Connections shows `@actualhandle` not `@109283746`.