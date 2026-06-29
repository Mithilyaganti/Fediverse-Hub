# Issue 13 — Engineering cleanup and documentation

| Field | Value |
|-------|-------|
| **Parent plan** | `docs/plans/2026-06-30-001-fix-fedistream-remediation-plan.md` |
| **Source unit** | U13 |
| **Type** | refactor |
| **Tier** | T1 |
| **Priority** | P3 |
| **Confidence** | high |
| **AFK** | ✅ Yes |
| **Blockers** | Issues 01–12 |

## What to build

Remove dead code, unused dependencies, and update README to match full-stack reality.

## Acceptance criteria

- [ ] `index_temp.js` deleted
- [ ] Unused `disconnectMastodon` removed or route wired (pick one, no orphan exports)
- [ ] Unused `validateUUID` import removed from `fediverse.js`
- [ ] `passport` removed from `package.json` if confirmed unused
- [ ] README covers backend, DB, Redis, OAuth env vars, validation commands
- [ ] React Query: either used for feed fetch or provider removed from `App.tsx`
- [ ] `npm test`, `npm run build`, `npm run lint` all pass

## Test expectations

- Full validation suite green

## Agent brief

1. Grep for unused exports and imports.
2. Rewrite README setup section (Docker + local).
3. Keep changes mechanical — no feature additions.

## Verification

```bash
cd backend && npm test
cd frontend && npm run build && npm run lint
```