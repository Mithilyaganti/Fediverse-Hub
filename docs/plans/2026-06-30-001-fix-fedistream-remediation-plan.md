# Plan — FediStream Audit Remediation

**Date:** 2026-06-30  
**Type:** fix  
**Tier:** T3 (privacy, security, cross-cutting social features)  
**Source artifacts:**

- `docs/brainstorms/2026-06-30-fedistream-remediation-requirements.md`
- `docs/align-notes/2026-06-30-audit-remediation-grilled.md`
- Full-stack audit (2026-06-30)

**Sequencing:** P0 → P1 → P2 → P3. Units marked **vertical** are independently shippable slices.

---

## Architecture decisions

| ID | Decision |
|----|----------|
| AD-P1 | Add `user_posts` junction table `(user_id, post_id)` with UNIQUE constraint; populate on every successful `storePost` during user-scoped ingestion |
| AD-P2 | Keep global `posts` dedup cache; visibility is junction-driven |
| AD-P3 | Local comments on `comments` / `comment_votes`; routes under `/api/feed/posts/:postId/comments` and `/api/comments/:commentId/vote` |
| AD-P4 | Mastodon interactions under `/api/feed/posts/:postId/favourite` and `/api/feed/posts/:postId/reply` |
| AD-P5 | Add `remote_username VARCHAR(255)` to `user_servers`; populate from OAuth `profile.username` |
| AD-P6 | Feed refresh: add `GET /api/feed/refresh/:jobId` or extend refresh response with pollable job status via existing queue stats pattern |
| AD-P7 | Dev queue routes: `NODE_ENV !== 'production'` + `authenticateToken` + optional `ADMIN_API_KEY` header |

---

## Implementation units

### U1. User-scoped timeline privacy fix ⬛ VERTICAL — P0

**Goal:** Ensure each user only sees posts ingested through their own connected accounts.

**Requirements:** FR-1

**Dependencies:** None

**Files:**

- `backend/src/database/schema.sql`
- `backend/src/services/contentAggregationService.js`
- `backend/src/controllers/feedController.js`
- `backend/test/contentAggregationService.userScope.test.js` (new)

**Approach:**

- Create `user_posts (id UUID PK, user_id UUID FK, post_id UUID FK, ingested_at TIMESTAMPTZ, UNIQUE(user_id, post_id))`.
- After `storePost` returns `id`, insert into `user_posts` for the ingesting `account.user_id`.
- Rewrite `getUserCachedPosts` / stats queries to join via `user_posts` instead of instance-only join.
- Migration note: existing rows without junction are invisible until user refreshes feed (document in issue).

**Execution note:** Test-first — two users, same instance, different ingestion → disjoint timelines.

**Patterns to follow:** Existing `storePost` ON CONFLICT pattern; `queries.js` helpers.

**Test scenarios:**

- Happy: User A ingests 5 posts → A sees 5, B sees 0
- Edge: Same post ingested for A and B (same public post on both timelines) → both see it, one `posts` row, two junction rows
- Error: Ingestion fails mid-batch → no orphan junction without post

**Verification:** Integration test proves isolation; manual two-account check on same instance.

---

### U2. Gate dev queue and test endpoints ⬛ VERTICAL — P0

**Goal:** Prevent unauthenticated data seeding and arbitrary fetch triggers.

**Requirements:** FR-2

**Dependencies:** None

**Files:**

- `backend/src/routes/queue.js`
- `backend/src/middleware/devOnly.js` (new)
- `backend/src/index.js`
- `docker-compose.yml`
- `AGENTS.md` or `README.md` (env documentation only)

**Approach:**

- New middleware: reject if `NODE_ENV === 'production'` OR require `authenticateToken` + dev flag.
- Apply to: `seed-test-data`, `test-content-fetch`, `cached-posts`, `test-simple`.
- Add compose env: `FRONTEND_URL`, `MASTODON_REDIRECT_URI`, strong `JWT_SECRET` placeholder comment.

**Test scenarios:**

- Unauthenticated POST to seed → 401 in all envs
- Production NODE_ENV → 404 or 403 on dev routes
- Authenticated dev → still works locally

**Verification:** `curl` without token returns 401; production guard returns forbidden.

---

### U3. Local nested comments end-to-end ⬛ VERTICAL — P1

**Goal:** User can view and post threaded comments on an aggregated post.

**Requirements:** FR-3

**Dependencies:** U1 (post access must be user-scoped)

**Files:**

- `backend/src/controllers/commentsController.js` (new)
- `backend/src/routes/comments.js` or extend `backend/src/routes/feed.js`
- `backend/src/middleware/validation.js` (comment body rules)
- `backend/test/comments.test.js` (new)
- `frontend/src/components/CommentSection.tsx`
- `frontend/src/lib/api.ts`
- `frontend/src/types/comment.ts` (new)

**Approach:**

- GET: verify user can access post via `user_posts`, fetch flat comments, build tree in controller or service.
- POST: auth required, validate content length, insert with `author_user_id = req.user.id`.
- Remove mock `fetchComments` entirely.

**Test scenarios:**

- Happy: Create top-level + nested reply → GET returns tree
- Edge: Comment on post user cannot see → 404
- Error: Empty content → 400

**Verification:** Comment survives page reload; no random regeneration.

---

### U4. Local comment voting end-to-end ⬛ VERTICAL — P1

**Goal:** User can upvote/downvote local comments with persisted state.

**Requirements:** FR-4

**Dependencies:** U3

**Files:**

- `backend/src/controllers/commentsController.js`
- `backend/src/routes/feed.js` or `comments.js`
- `frontend/src/components/CommentSection.tsx`
- `frontend/src/components/Comment.tsx`
- `frontend/src/lib/api.ts`

**Approach:**

- POST vote: upsert `comment_votes`, recalculate `upvotes`/`downvotes` on `comments` (or compute on read — pick one, document).
- Return updated comment node.
- Frontend `handleVote` calls API.

**Test scenarios:**

- Toggle up → none → down → count correct
- Duplicate vote from same user replaces prior

**Verification:** Vote state persists after reload.

---

### U5. Mastodon favourite (like) proxy end-to-end ⬛ VERTICAL — P1

**Goal:** User can favourite/unfavourite a Mastodon-origin post from the feed.

**Requirements:** FR-5

**Dependencies:** U1

**Files:**

- `backend/src/controllers/interactionsController.js` (new)
- `backend/src/routes/feed.js`
- `backend/src/services/mastodonApiClient.js`
- `backend/test/interactions.favourite.test.js` (new)
- `frontend/src/components/Post.tsx`
- `frontend/src/lib/api.ts`

**Approach:**

- Resolve post by ID + user scope; verify `platform === 'mastodon'`.
- Load user's token for matching `instance_url`.
- Call `favouriteStatus` / `unfavouriteStatus` on `original_id`.
- Update local `favourites_count` in `posts`.
- Frontend: heart click toggles with loading state.

**Test scenarios:**

- Happy: Favourite returns favourited=true and incremented count
- Error: No connection for instance → 400
- Error: Lemmy post → 400 platform not supported

**Verification:** Count changes in UI; repeated click unfavourites.

---

### U6. Mastodon reply proxy end-to-end ⬛ VERTICAL — P1

**Goal:** User can reply to a Mastodon post from post detail page.

**Requirements:** FR-6

**Dependencies:** U1, U5 (shared interactions controller patterns)

**Files:**

- `backend/src/controllers/interactionsController.js`
- `backend/src/routes/feed.js`
- `frontend/src/pages/PostComments.tsx`
- `frontend/src/components/ReplyForm.tsx`
- `frontend/src/lib/api.ts`

**Approach:**

- POST reply with content validation (500 chars Mastodon or 280 per existing form — align to form).
- Use `mastodonApiClient.replyToStatus(original_id, content)`.
- Remove `console.log` handler.

**Test scenarios:**

- Happy: Valid reply → 201 + confirmation
- Error: Token revoked → 502 with message

**Verification:** Reply form clears on success; error shown on failure.

---

### U7. Reliable feed refresh with job polling ⬛ VERTICAL — P1

**Goal:** User sees updated posts after refresh, not empty/stale cache.

**Requirements:** FR-7

**Dependencies:** U1

**Files:**

- `backend/src/controllers/feedController.js`
- `backend/src/routes/feed.js`
- `backend/src/services/queueService.js`
- `frontend/src/components/Feed.tsx`
- `frontend/src/pages/MastodonOAuthSuccess.tsx`
- `frontend/src/lib/api.ts`

**Approach:**

- `refreshFeed` returns `job_id` (already does).
- Add `GET /api/feed/refresh/status/:jobId` returning BullMQ job state + result summary.
- Frontend: after refresh, poll until completed/failed (max 30s), then `loadPosts`.
- Invalidate timeline cache on job completion in worker (optional enhancement).

**Test scenarios:**

- Job completes → timeline has new posts
- Job fails → user sees error toast
- Queue unavailable → explicit message (existing behavior, improve copy)

**Verification:** Refresh → spinner → posts appear without manual second click.

---

### U8. Connection username display and OAuth storage ⬛ VERTICAL — P2

**Goal:** Connected accounts show `@username` not numeric ID.

**Requirements:** FR-8

**Dependencies:** None (can ship independently; touches OAuth write path)

**Files:**

- `backend/src/database/schema.sql`
- `backend/src/services/mastodonAuthService.js`
- `backend/src/controllers/fediverseController.js`
- `frontend/src/pages/Connections.tsx`
- `frontend/src/types/mastodon.ts`

**Approach:**

- Add `remote_username` column; set from `profile.username` in `handleCallback`.
- `getMastodonConnections` returns `remoteUsername`.
- UI: `@{remoteUsername}`.

**Test scenarios:**

- New OAuth connection stores username
- Legacy rows: fall back to `remote_user_id` if username null

**Verification:** Connections page shows human-readable handle.

---

### U9. Real FediStream user profile page ⬛ VERTICAL — P2

**Goal:** Profile menu shows actual logged-in user info and their scoped posts.

**Requirements:** FR-9

**Dependencies:** U1

**Files:**

- `backend/src/controllers/userController.js` (new)
- `backend/src/routes/users.js` (new)
- `backend/src/index.js`
- `frontend/src/pages/UserProfile.tsx`
- `frontend/src/components/ProfileButton.tsx`
- `frontend/src/lib/api.ts`

**Approach:**

- `GET /api/users/me` — profile + stats from `user_profiles`.
- `GET /api/users/me/posts` — posts where `author_username` matches any connected `remote_username` OR separate "my posts" from scoped feed filter.
- Remove all mock fetch functions from `UserProfile.tsx`.
- Profile link: `/profile` or `/user/me` (not email prefix).

**Test scenarios:**

- Authenticated user sees display name, bio, post count
- Unauthenticated `/profile` redirects to login

**Verification:** Profile shows same email user's display name from signup.

---

### U10. Rich post content and media rendering ⬛ VERTICAL — P2

**Goal:** Posts display links, formatting, and attachments instead of stripped plain text only.

**Requirements:** FR-10

**Dependencies:** U1

**Files:**

- `frontend/src/components/Post.tsx`
- `frontend/src/lib/feed.ts`
- `frontend/src/types/post.ts`
- `frontend/package.json` (add dompurify if needed)

**Approach:**

- Map `content_html` and `media_attachments` in `mapTimelinePost`.
- Render with DOMPurify-sanitized HTML or `@tailwindcss/typography` prose block.
- Image attachments: render thumbnails with link to full URL.

**Test scenarios:**

- Post with `<a href>` renders clickable link
- Post with image attachment shows preview
- Script tag in content is stripped

**Verification:** Mastodon post with hashtag/link displays correctly.

---

### U11. Settings page with theme sync ⬛ VERTICAL — P2

**Goal:** User settings persist and theme matches `/api/settings`.

**Requirements:** FR-11

**Dependencies:** None

**Files:**

- `frontend/src/pages/Settings.tsx` (new)
- `frontend/src/App.tsx`
- `frontend/src/components/ThemeToggle.tsx`
- `frontend/src/contexts/AuthContext.tsx`
- `frontend/src/lib/api.ts`

**Approach:**

- API client: `getSettings`, `updateSettings`.
- On login, apply theme from user settings via `setTheme`.
- ThemeToggle writes through to API (debounced).
- Add route `/settings` and header link.

**Test scenarios:**

- Change theme → reload → theme persists
- Toggle notifications setting saves

**Verification:** Settings survive logout/login.

---

### U12. Platform honesty and mock removal sweep ⬛ VERTICAL — P2

**Goal:** UI no longer implies Lemmy/PeerTube work when they do not.

**Requirements:** FR-12

**Dependencies:** U3, U9 (mocks already replaced in those slices; this catches stragglers)

**Files:**

- `frontend/src/pages/UserProfile.tsx` (if any remaining)
- `frontend/src/components/ServerSelector.tsx`
- `frontend/src/components/Feed.tsx`
- `backend/src/controllers/feedController.js`

**Approach:**

- Supported platforms badge: Mastodon only active.
- Optional "Coming soon" section for others in Connections page.
- Remove hardcoded random platform assignment anywhere left.

**Verification:** No `Math.random` platform selection in frontend codebase.

---

### U13. Engineering cleanup and documentation ⬛ VERTICAL — P3

**Goal:** Remove dead code; align README with reality.

**Requirements:** FR-13

**Dependencies:** All prior slices merged

**Files:**

- `backend/src/controllers/fediverseController.js`
- `backend/src/routes/fediverse.js`
- `backend/src/index_temp.js` (delete)
- `backend/package.json` (remove unused `passport` if confirmed unused)
- `README.md`
- `frontend/src/App.tsx` (React Query: adopt for feed or remove provider)

**Approach:**

- Delete unused `disconnectMastodon` export or wire consistently.
- Remove unused imports (`validateUUID` if still unused).
- README: full-stack setup, env vars, OAuth flow, validation commands.

**Verification:** `npm test`, `npm run build`, `npm run lint` pass; grep shows no mock comment generators.

---

### U14. OAuth token refresh — PREPARATORY / P2

**Goal:** Expired Mastodon tokens refresh automatically when `refresh_token` present.

**Requirements:** (implicit from audit)

**Dependencies:** U8

**Files:**

- `backend/src/services/mastodonAuthService.js`
- `backend/src/services/mastodonApiClient.js`
- `backend/src/services/contentAggregationService.js`

**Approach:**

- Before API call, if `token_expires_at` past, call `/oauth/token` refresh grant.
- Update `user_servers` tokens.
- Mark connection `expired` if refresh fails.

**Slice note:** Can be folded into U8 if small; kept separate if refresh grant testing is non-trivial.

**Verification:** Expired token auto-refreshes; fetch succeeds without user re-auth.

---

## Deferred epics (out of scope)

| Epic | Notes |
|------|-------|
| **E-Lemmy** | Phase 20 — auth, client, ingestion, normalization |
| **E-PeerTube** | Same pattern as Lemmy |
| **E-Search** | Not in todo phases yet |
| **E-Password reset** | No email infra |

---

## High-risk areas

1. **U1 migration** — wrong join breaks empty feeds; must have tests
2. **U5/U6 token scopes** — `write` scope required; document in connect flow
3. **U10 XSS** — must sanitize HTML
4. **U7 polling** — Redis down must not hang UI forever

## Rollout

1. Ship U1 + U2 together (P0 release)
2. Ship U3–U7 (Mastodon social MVP)
3. Ship U8–U12 (polish)
4. Ship U13 + U14

## Vertical-slice readiness

| Unit | Vertical? | AFK-safe? |
|------|-----------|-----------|
| U1 | ✅ | ✅ |
| U2 | ✅ | ✅ |
| U3 | ✅ | ✅ |
| U4 | ✅ | ✅ |
| U5 | ✅ | ✅ (mock Mastodon in test) |
| U6 | ✅ | ⚠️ HITL for live instance verification |
| U7 | ✅ | ✅ |
| U8 | ✅ | ✅ |
| U9 | ✅ | ✅ |
| U10 | ✅ | ✅ |
| U11 | ✅ | ✅ |
| U12 | ✅ | ✅ |
| U13 | ✅ | ✅ |
| U14 | ⚠️ | HITL — needs real OAuth refresh behavior |

## Recommended next skill

`vc-slice` → `vc-triage` → `vc-execute`