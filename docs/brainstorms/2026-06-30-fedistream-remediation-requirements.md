# Requirements — FediStream Audit Remediation

**Date:** 2026-06-30  
**Status:** Aligned  
**Parent alignment:** `docs/align-notes/2026-06-30-audit-remediation-grilled.md`

---

## Problem statement

FediStream presents a polished UI but several core flows are fake (comments, profiles, replies, likes), while the real feed path has a **privacy defect** (cross-user post leakage) and **security gaps** (public dev endpoints). Users cannot trust the product until these are fixed.

## Goals

1. **Trust** — timelines are private per user; tokens/endpoints are protected.
2. **Truth** — UI reflects database and platform API state, not mocks.
3. **Completeness (Mastodon MVP)** — connect, ingest, view, like, reply, comment locally.
4. **Clarity** — deferred platforms (Lemmy, PeerTube) are not faked in UI.

## Non-goals (this remediation)

- Lemmy / PeerTube integration
- Full-text search
- Real-time push / websockets
- Email verification / password reset
- Federated comment import from Mastodon context API
- Mobile apps

## Functional requirements

### FR-1 User-scoped timeline (P0)

- When posts are ingested for user U, only U sees them in `/api/feed/timeline`.
- Ingestion records user↔post association at write time.
- Stats and single-post fetch respect same scope.

### FR-2 Secure operations surface (P0)

- `/api/queue/seed-test-data`, `/api/queue/test-content-fetch`, `/api/queue/cached-posts`, `/api/queue/test-simple` require auth + non-production guard (or removal).
- Docker compose documents `JWT_SECRET`, `FRONTEND_URL`, `MASTODON_REDIRECT_URI`.

### FR-3 Local nested comments (P1)

- `GET /api/feed/posts/:postId/comments` returns nested tree from `comments` table.
- `POST /api/feed/posts/:postId/comments` creates comment (optional `parentCommentId`).
- Frontend `CommentSection` uses API; removes mock generator.

### FR-4 Local comment voting (P1)

- `POST /api/comments/:commentId/vote` with `voteType: up|down|none`.
- Updates `comment_votes` and aggregate counts; frontend persists votes.

### FR-5 Mastodon like proxy (P1)

- `POST /api/feed/posts/:postId/favourite` toggles favourite via Mastodon API.
- Frontend heart button reflects state; count updates from response or refetch.

### FR-6 Mastodon reply proxy (P1)

- `POST /api/feed/posts/:postId/reply` sends reply via Mastodon API.
- `PostComments` reply form calls API; removes `console.log` stub.

### FR-7 Reliable feed refresh (P1)

- After `POST /api/feed/refresh`, client can poll job status or receive completion signal before reloading timeline.
- OAuth success page waits for fetch completion or shows honest status.

### FR-8 Connection identity display (P2)

- Connections show `@username` not numeric Mastodon account ID.
- Store `remote_username` at OAuth (or map from profile).

### FR-9 Real FediStream user profile (P2)

- `GET /api/users/me/profile` (or extend `/api/auth/user`) with posts authored in user's scoped feed.
- Profile page loads real data; header profile link uses FediStream identity.

### FR-10 Rich post rendering (P2)

- Render sanitized HTML or linkified content; display media attachments when present.
- Map `content_html` / `media_attachments` in frontend.

### FR-11 Settings + theme sync (P2)

- Settings page: theme, language, notifications.
- Theme toggle reads/writes `/api/settings`; respects user preference on login.

### FR-12 Platform honesty in UI (P2)

- Remove random Lemmy/PeerTube badges from mock paths.
- Feed/sources UI shows Mastodon as supported; others as "coming soon" if shown at all.

### FR-13 Cleanup (P3)

- Remove dead code: `disconnectMastodon` unused route fn, `index_temp.js`, unused imports.
- Update README to reflect full-stack architecture.
- Wire React Query for feed/auth or remove unused provider (decision in slice).

## Acceptance criteria (program level)

- [ ] Two users on same instance see different timelines after fix
- [ ] No unauthenticated access to seed/test queue routes in production config
- [ ] Comment thread on post page survives reload
- [ ] Like on Mastodon post persists on origin (verified via refetch)
- [ ] Reply appears on Mastodon (or clear error if token lacks scope)
- [ ] `npm test` and `npm run build` pass after each slice merge