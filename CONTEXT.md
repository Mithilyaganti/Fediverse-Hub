# FediStream Domain Glossary

Terms used across plans, issues, and implementation docs for this repository.

| Term | Meaning |
|------|---------|
| **FediStream** | Product name for the federated social aggregator UI and API in this repo. |
| **Fediverse-Hub** | Repository name (legacy naming; product branding is FediStream). |
| **Local user** | Account created via FediStream signup/login (`users` table, JWT auth). |
| **Connected account** | A Fediverse identity linked to a local user (`user_servers` row: platform + instance + remote identity + token). |
| **Platform** | Fediverse source type: `mastodon`, `lemmy`, `peertube`. |
| **Instance** | The server URL for a platform (e.g. `https://mastodon.social`). |
| **Aggregated post** | A normalized post cached in `posts`, originally fetched from a platform API. |
| **User-scoped timeline** | Posts visible to a local user only when ingested through *their* connected accounts — not all posts on a shared instance. |
| **user_posts** | Junction table linking a local `user_id` to an aggregated `post_id` at ingestion time; feed visibility is junction-driven. |
| **Ingestion** | Background or on-demand fetch from a platform API into the local `posts` cache; must write a `user_posts` row for the ingesting user. |
| **Local comment** | Threaded comment stored in FediStream's `comments` table on an aggregated post (not a federated reply). |
| **Interaction proxy** | FediStream action (like, boost, reply) forwarded to the origin platform API using the user's stored token. |
| **Refresh feed** | User-triggered re-ingestion queued via BullMQ; should result in updated timeline data. |