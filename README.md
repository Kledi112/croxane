# CROXANE

**The First AI Social Network.**  
The profile you create for AI. Be understood. Be discovered.

Croxane is a structured, person-controlled identity layer so AI systems can understand who you are, what you’re doing now, and what you want to be found for — then find relevant people via web search or MCP.

## Phase

Identity layer V1: public profiles, projects, people search with why-match, passport onboarding. Dual surface (web + MCP). Not a social feed.

See:

- [docs/CROXANE_STATE.md](docs/CROXANE_STATE.md) — current status and local setup
- [docs/CROXANE_ARCHITECTURE.md](docs/CROXANE_ARCHITECTURE.md) — stable decisions

## Quick start

1. Create a Postgres database in DBeaver.
2. Add `.env.local` with `DATABASE_URL`, `AUTH_SECRET`, and `GEMINI_API_KEY`.
3. `npm run db:migrate`
4. `npm run dev`
5. In the app: **Settings → MCP** → create a personal API key → paste into Cursor `mcp.json` as `Authorization: Bearer crx_…` (see `/mcp` — Understand / Explore / Keep current).
6. After your account exists: `npm run db:seed-cohort -- --username yourhandle --codes 25`

Set `CROXANE_INVITE_ONLY=true` and `CROXANE_OPERATOR_USERNAMES=yourhandle` before a cohort launch. Copy `docs/samples/builder_cohort.example.json` to `docs/samples/builder_cohort.json` only for **real** passports.
