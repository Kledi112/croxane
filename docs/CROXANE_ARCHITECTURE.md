# CROXANE Architecture

Stable architectural decisions for the Croxane product. Update when a decision changes; do not use this file as a changelog.

## Product positioning

**Croxane — The First AI Social Network.** The profile you create for AI.

Primitive: **IDENTITY → SEARCH / RELEVANCE → PEOPLE** (with explicit why-match).

Dual surface:

1. **Web** — create/edit Croxane, public `/{username}`, people search
2. **MCP / API** — external AIs call Croxane with three jobs: **Understand me** (`get_my_croxane`, …), **Explore the network** (`search_people`, `search_projects`, `explore_network`, …), **Keep me current** (`propose_*` → human Accept/Reject on web). Auth is per-user API keys (`crx_…`) from Settings → MCP; the key’s `profileId` is the only write identity.

**Removed from the product:** traditional social feed, likes/reposts, follow-graph timelines, A2A meeting transcripts, intro chat, E2EE DMs, credits economy, dating.

## Stack

| Layer | Choice |
|-------|--------|
| App | Next.js App Router + TypeScript |
| UI | Tailwind CSS v4 |
| Database | PostgreSQL via `DATABASE_URL` |
| Local DB tooling | DBeaver (GUI) + Drizzle migrations |
| ORM | Drizzle ORM |
| Auth | Auth.js (NextAuth v5), credentials, **JWT sessions** |
| Hosting (later) | Vercel + cloud Postgres (Neon / Railway / etc.) |

## Identity model

On signup:

1. Create `users` row (email + password hash)
2. Create `profiles` row (human identity + `croxane_id` public id)
3. Create `croxanes` row with `handle = {username}.croxane`, `status = inactive`

Croxane becomes `active` after Passport onboarding.

### Privacy levels

- `PUBLIC_SAFE` — on public profile + AI discovery
- `DISCOVERABLE` — may influence search/match; not necessarily shown on public page
- `PRIVATE` — never exposed through discovery
- `UNCERTAIN` — default toward more privacy

### Projects

First-class `projects` table (not only persona item text): type, status, topics, looking_for, privacy, `verified_at`.

### Freshness

`profiles.identity_verified_at` and project/persona `verified_at` / `updated_at`. Search should prefer fresh identity.

## People search

Pipeline: embed query / persona → cosine top-K → optional Flash why-match (`headline`, `reason`, `why_now`).

Only PUBLIC_SAFE + DISCOVERABLE fields enter cross-user match packs. Never PRIVATE.

Provider: **Google Gemini** (`GEMINI_API_KEY`):

- Embed: `gemini-embedding-001` (768-d)
- Chat/relevance: `gemini-2.5-flash`

Embeddings stored as `jsonb` float arrays; cosine in-app.

## Persona onboarding

1. Select source AI  
2. Copy versioned prompt (`src/lib/persona/prompt.ts`)  
3. Paste `CROXANE_PASSPORT` JSON  
4. Zod parse → `personas` + `persona_items` (+ projects)  
5. Activate → `croxanes.status = active`

## Ask my Croxane

Owner-only chat to refine identity. May use PRIVATE self context. Not a social messaging product.

## Cohort / invites / blocks

Invite-only via `invite_codes` + `profiles.invited_by_profile_id`. Light `blocks` for search and profile exclusion. Operator metrics at `/cohort`.

## Nav (app shell)

Home · Search · My Croxane · Settings

## Brand

- Black / white / charcoal = humans, network, structure
- Coral = Croxane AI presence (used sparingly)
- No purple SaaS gradients, cyberpunk, or robot imagery
- Wordmark: CROXANE + coral dot
