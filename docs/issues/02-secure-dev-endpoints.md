# Issue 02 — Secure dev queue and test endpoints

| Field | Value |
|-------|-------|
| **Parent plan** | `docs/plans/2026-06-30-001-fix-fedistream-remediation-plan.md` |
| **Source unit** | U2 |
| **Type** | fix |
| **Tier** | T2 |
| **Priority** | P0 |
| **Confidence** | high |
| **AFK** | ✅ Yes |
| **Blockers** | none |

## What to build

Prevent unauthenticated abuse of development queue routes; harden Docker OAuth-related env vars.

## Acceptance criteria

- [ ] `POST /api/queue/seed-test-data` requires authentication
- [ ] `POST /api/queue/test-content-fetch` requires authentication
- [ ] `GET /api/queue/cached-posts` requires authentication
- [ ] `POST /api/queue/test-simple` requires authentication
- [ ] All above return 403/404 when `NODE_ENV=production`
- [ ] `docker-compose.yml` includes `FRONTEND_URL` and `MASTODON_REDIRECT_URI` for backend
- [ ] README or AGENTS documents required env vars

## Test expectations

- Manual curl without token → 401
- Optional unit test for `devOnly` middleware

## Agent brief

1. Create `backend/src/middleware/devOnly.js` combining auth + production guard.
2. Apply to unprotected routes in `queue.js`.
3. Update `docker-compose.yml` backend environment block.
4. Do not break authenticated local dev workflows.

## Verification

```bash
curl -X POST http://localhost:3000/api/queue/seed-test-data  # expect 401
```