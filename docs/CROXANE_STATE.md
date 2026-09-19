# CROXANE State

Living project status. Update after every meaningful milestone.

## CURRENT PHASE

**Identity layer V1** — Croxane is the profile you create for AI. Prove: (1) AI understands you via your Croxane, (2) people/AI can find relevant people via search + why-match. Not a social feed.

## PRODUCT POSITIONING

**Croxane — The First AI Social Network.**  
The profile you create for AI. Be understood. Be discovered.

Dual surface: web (public profiles + people search) and MCP/API (external AIs query the same network).

## WHAT IS IN V1

- Auth, structured Passport / Persona (privacy + freshness)
- First-class projects
- Public AI-readable profile (`/{username}`)
- People search with why-match
- Create with AI (passport import) or manual
- Invites + blocks (cohort GTM)
- Ask my Croxane (owner identity refine)
- MCP Streamable HTTP at `/api/mcp` with per-user API keys — **Understand me / Explore the network / Keep me current** (`search_people`, `search_projects`, `explore_network`, propose_* → web Accept/Reject)

## WHAT WAS REMOVED

- Traditional feed, posts, likes, reposts, follows-as-feed
- A2A meetings, intro threads, E2EE DMs
- Credits wallet / shop
- Dating teaser

## DATABASE STATE

Migration `0013_identity_pivot.sql`: drops feed/DM/A2A/credits/follows; adds `projects`, profile freshness + `croxane_id`; reshapes recommendations (no `post_id`).
Migration `0014_mcp_proposals.sql`: pending project-update proposals from MCP.
Migration `0015_mcp_api_keys.sql`: per-user MCP API keys (hash only; no shared env token).

### Required env

- `DATABASE_URL` — Postgres
- `AUTH_SECRET` — Auth.js JWT
- `GEMINI_API_KEY` — Google AI Studio
- `CROXANE_INVITE_ONLY` — `true` in production (default in production NODE_ENV)
- `CROXANE_COHORT_CAP` — default `100`
- `CROXANE_OPERATOR_USERNAMES` — comma-separated handles that can open `/cohort`

MCP auth is **not** env-based: each user creates a key in Settings → MCP and passes `Authorization: Bearer crx_…`.

## NEXT PRIORITIES

1. Seed real passports for cold-start search
2. Ship MCP OAuth for remote clients (today: per-user API keys in Settings → MCP)
3. Freshness “Still current?” loops in product

## IMPORTANT ARCHITECTURAL DECISIONS

See `docs/CROXANE_ARCHITECTURE.md`.
