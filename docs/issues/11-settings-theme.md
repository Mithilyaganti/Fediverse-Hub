# Issue 11 — Settings page with theme sync

| Field | Value |
|-------|-------|
| **Parent plan** | `docs/plans/2026-06-30-001-fix-fedistream-remediation-plan.md` |
| **Source unit** | U11 |
| **Type** | feat |
| **Tier** | T1 |
| **Priority** | P2 |
| **Confidence** | high |
| **AFK** | ✅ Yes |
| **Blockers** | none |

## What to build

Wire existing `/api/settings` to a Settings page; sync theme with `next-themes`.

## Acceptance criteria

- [ ] `GET/PUT /api/settings` called from `apiClient`
- [ ] `/settings` page: theme, language, notification toggles
- [ ] On login, `AuthContext` applies saved theme
- [ ] `ThemeToggle` persists preference to API
- [ ] Link to settings from profile dropdown

## Test expectations

- Manual: change theme → logout → login → theme restored

## Agent brief

1. Create `Settings.tsx` with form bound to API.
2. Extend `api.ts` with settings methods.
3. On `getCurrentUser` success, fetch settings and `setTheme`.
4. Debounce theme PUT on toggle.

## Verification

Set dark mode in settings → reload → still dark.