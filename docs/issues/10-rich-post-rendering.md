# Issue 10 — Rich post content and media rendering

| Field | Value |
|-------|-------|
| **Parent plan** | `docs/plans/2026-06-30-001-fix-fedistream-remediation-plan.md` |
| **Source unit** | U10 |
| **Type** | feat |
| **Tier** | T2 |
| **Priority** | P2 |
| **Confidence** | high |
| **AFK** | ✅ Yes |
| **Blockers** | Issue 01 |

## What to build

Display Mastodon HTML content and media attachments safely in feed and post detail.

## Acceptance criteria

- [ ] `mapTimelinePost` includes `contentHtml` and `mediaAttachments`
- [ ] `Post.tsx` renders sanitized HTML (DOMPurify or equivalent)
- [ ] Image/video attachments show previews with links
- [ ] Script tags and event handlers stripped (XSS safe)
- [ ] Plain-text fallback if HTML empty

## Test expectations

- Sanitizer test: `<script>alert(1)</script>` removed
- Link in content remains clickable

## Agent brief

1. Add `dompurify` + `@types/dompurify` to frontend.
2. Extend `PostData` type.
3. Use `prose` typography classes for rendered HTML.
4. Parse `media_attachments` JSON from API.

## Verification

Mastodon post with link and image displays both correctly in feed.