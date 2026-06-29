# Alignment Notes — Audit Remediation (Grilled)

**Date:** 2026-06-30  
**Source:** Full-stack audit of fake/unimplemented/broken areas  
**Depth:** Deep (privacy, security, product integrity)

---

## Intent

Remediate FediStream from a partially-built demo into a trustworthy MVP: real data paths for feed, comments, interactions, and profiles; no cross-user leakage; no public dev endpoints; remove or replace all frontend mocks.

## Target user / actor

- **Local user** — signs up, connects Mastodon, reads aggregated timeline, comments locally, likes/replies on Mastodon-origin posts.
- **Operator** — runs stack via Docker with safe defaults.

## Success looks like

1. User A never sees posts ingested only for User B, even on the same instance.
2. Comments, votes, likes, and replies persist and reflect real API/DB state.
3. Profile page shows the logged-in FediStream user, not random mock data.
4. Refresh feed reliably shows new posts within a reasonable wait/poll window.
5. Dev/test endpoints are gated; Docker OAuth env vars are documented and set.
6. Lemmy/PeerTube remain explicitly deferred (listed but not fake-implemented).

## Alternatives considered

### A. User-scoped feed via junction table (chosen)

Add `user_posts (user_id, post_id, ingested_at)` populated at ingestion time. Feed joins `user_posts` → `posts`. Global `posts` remains deduplicated cache.

- **Pros:** Fixes privacy without duplicating post rows; supports multi-user same-instance cleanly.
- **Cons:** Migration + backfill for existing rows; ingestion must always write junction.
- **Risk:** Missed code paths that ingest without junction — mitigated by tests.

### B. Add `user_id` directly on `posts` rows

Each ingestion creates per-user post copies.

- **Rejected:** Duplicates content for every user; breaks UNIQUE(original_id, platform, instance_url) model.

### C. Filter feed by author = remote_user_id

Only show posts authored by the connected account.

- **Rejected:** Home timeline includes follows' posts, not just self-authored — wrong product semantics.

### D. Keep mock comments; ship Mastodon-only federated context API

Use Mastodon `/statuses/:id/context` for comments UI.

- **Rejected for MVP:** `todo.md` Phase 18 specifies local nested comments; schema already exists; Reddit-style local threads are a product differentiator. Federated context can be a later enhancement slice.

### E. Remove UserProfile / author links until real profiles exist

Hide broken navigation.

- **Rejected:** User expects profile from header menu; better to wire real FediStream profile API slice.

## Rejected alternatives (summary)

- Per-user post row duplication (B)
- Self-authored-only feed filter (C)
- Defer all social features and only fix privacy (too narrow for user ask)
- Implement Lemmy/PeerTube in same tranche as bug fixes (scope explosion)

## Key risks / assumptions

| Risk | Mitigation |
|------|------------|
| Existing DB has cross-user polluted data | Migration backfill: link existing posts to users who share instance + ingested before fix only if provable; otherwise require re-refresh |
| Redis down → refresh appears broken | Surface queue status in API; synchronous fallback for single-user refresh optional |
| OAuth redirect mismatch in Docker | Document + compose env vars in dedicated slice |
| `remote_user_id` stores numeric Mastodon ID | Store `remote_username` column or use profile.username at OAuth; display fix in connections UI |
| Large scope | Phased slices: P0 security/privacy → P1 social truth → P2 polish → P3 platforms |

## Assumptions

- MVP scope is **Mastodon-complete** for interactions (like, reply); Lemmy/PeerTube are Phase 2 platform epic.
- Local comments use existing `comments` + `comment_votes` schema.
- No email/password reset in this remediation tranche unless trivial (deferred).
- GitHub issues will be created from `docs/issues/` manually or in a follow-up.

## Open questions (resolved for planning)

| Question | Decision |
|----------|----------|
| Backfill strategy for user_posts? | On migration, delete orphaned visibility; users re-refresh feed |
| Settings UI scope? | Include theme + notifications sync slice (backend exists) |
| HTML rendering safety? | Use sanitized HTML render (DOMPurify or strip + linkify); no raw `dangerouslySetInnerHTML` without sanitizer |

## Recommended next skill

`vc-plan` → `vc-slice`