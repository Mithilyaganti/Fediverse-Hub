# Issue 12 — Platform honesty and mock removal sweep

| Field | Value |
|-------|-------|
| **Parent plan** | `docs/plans/2026-06-30-001-fix-fedistream-remediation-plan.md` |
| **Source unit** | U12 |
| **Type** | fix |
| **Tier** | T1 |
| **Priority** | P2 |
| **Confidence** | high |
| **AFK** | ✅ Yes |
| **Blockers** | Issues 03, 09 (primary mocks already removed) |

## What to build

Remove misleading Lemmy/PeerTube signals; ensure no random/fake data remains in UI.

## Acceptance criteria

- [ ] No `Math.random` in frontend page/component data fetching (grep clean)
- [ ] Feed/sources only mark Mastodon as fully supported
- [ ] Lemmy/PeerTube shown as "Coming soon" if mentioned at all
- [ ] `supported_platforms` in API response documented in UI copy
- [ ] ServerSelector user counts labeled as approximate OR removed

## Test expectations

```bash
# From repo root — should return no matches in src/pages and src/components (excluding ui/)
rg "Math\.random" frontend/src/pages frontend/src/components --glob '!**/ui/**'
```

## Agent brief

1. Audit grep for mock/fake patterns.
2. Update Connections/Feed copy for honest platform support.
3. Optional: add small "Platforms" info card.

## Verification

New user understands only Mastodon is live today.