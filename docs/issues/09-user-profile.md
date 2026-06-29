# Issue 09 — Real FediStream user profile page

| Field | Value |
|-------|-------|
| **Parent plan** | `docs/plans/2026-06-30-001-fix-fedistream-remediation-plan.md` |
| **Source unit** | U9 |
| **Type** | feat |
| **Tier** | T2 |
| **Priority** | P2 |
| **Confidence** | high |
| **AFK** | ✅ Yes |
| **Blockers** | Issue 01 |

## What to build

Replace mock user profile with real logged-in user data and scoped posts.

## Acceptance criteria

- [ ] `GET /api/users/me` returns profile from `user_profiles` + user email
- [ ] `GET /api/users/me/posts` returns user's scoped posts (paginated)
- [ ] Route `/profile` shows authenticated user's data
- [ ] `ProfileButton` navigates to `/profile` not email-prefix mock path
- [ ] All mock functions removed from `UserProfile.tsx`
- [ ] `/user/:username` either removed or redirects to real lookup (decision: `/profile` for self)

## Test expectations

- API test for authenticated profile fetch
- 401 without token

## Agent brief

1. New `userController.js` + `routes/users.js`, mount in `index.js`.
2. Posts tab: filter scoped feed by connected `remote_username` values OR posts user ingested — document chosen filter.
3. Rewrite `UserProfile.tsx` to use API; keep tabs UI.

## Verification

Signup as "Alice" → Profile shows Alice display name and real feed posts.