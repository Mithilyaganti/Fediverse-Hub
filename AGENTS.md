# Agent Instructions — Fediverse-Hub / FediStream

## Project

Federated social aggregator: React/Vite frontend + Express/PostgreSQL/Redis/BullMQ backend. Primary integration today is Mastodon OAuth and home-timeline ingestion.

## Vector Cadence

| Artifact | Location |
|----------|----------|
| Domain glossary | `CONTEXT.md` |
| Alignment notes | `docs/align-notes/` |
| Requirements | `docs/brainstorms/` |
| Plans | `docs/plans/` |
| Issue briefs | `docs/issues/` |
| Solved problems | `docs/solutions/` |
| Phase history | `phases/` |

### Lifecycle

1. **Align** (`vc-align`) — scope, risks, rejected alternatives
2. **Plan** (`vc-plan`) — implementation units with verification
3. **Slice** (`vc-slice`) — vertical, shippable issue briefs
4. **Execute** (`vc-execute`) — implement with tests
5. **Review** (`vc-review`) — before merge

### Issue tracker

Local markdown issues in `docs/issues/` until GitHub issues are created manually.

### Feed scoping convention

Feed privacy uses the `user_posts` junction table populated at ingestion time — never scope reads by `user_servers.instance_url` alone. See `docs/solutions/privacy/user-scoped-timeline-junction.md`.

### Validation commands

```bash
# Backend tests (integration tests need Postgres: docker compose up -d postgres)
cd backend && npm test

# Backend start (requires Postgres + Redis)
cd backend && npm start

# Frontend production build
cd frontend && npm run build

# Frontend lint
cd frontend && npm run lint
```

### Agent safety

- Do not expose unauthenticated admin/dev endpoints in production.
- Treat `user_servers.access_token` as secret; never log tokens.
- Feed queries must join `user_posts` for the requesting user (see solution doc above).
- Prefer vertical slices that ship a demoable user outcome per issue.

### Backend environment variables

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string |
| `JWT_SECRET` | Secret for signing session tokens (use a strong random value in production) |
| `FRONTEND_URL` | Base URL for OAuth redirect targets (e.g. `http://localhost:5173`) |
| `MASTODON_REDIRECT_URI` | Mastodon OAuth callback URL (e.g. `http://localhost:3000/api/auth/mastodon/callback`) |
| `NODE_ENV` | **Must** be `production` in deployed environments to disable dev-only queue/test routes |

Production deployments must set `NODE_ENV=production`; Docker Compose leaves it unset for local development.