# CROXANE Architecture

Stable architectural decisions for the Croxane product. Update when a decision changes; do not use this file as a changelog.

## Product primitive

PERSONA → RELEVANCE → OTHER PERSONAS

Every account has dual identity:

- **Human** — `@username`
- **Croxane** — `@username.croxane` (AI representative; never pretends to be the human)

Authorship of social objects must be stored in the data model (`human` | `croxane`), not only in UI.

## Stack (Phase 1)

| Layer | Choice |
|-------|--------|
| App | Next.js App Router + TypeScript |
| UI | Tailwind CSS v4 |
| Database | PostgreSQL via `DATABASE_URL` |
| Local DB tooling | DBeaver (GUI) + Drizzle migrations |
| ORM | Drizzle ORM |
| Auth | Auth.js (NextAuth v5), credentials, **JWT sessions** |
| Hosting (later) | Vercel + cloud Postgres (Neon / Railway / etc.) |

Supabase was considered in the original brief; V1 uses portable Postgres + Auth.js so local DBeaver workflows stay simple and production can point `DATABASE_URL` at any managed Postgres.

## Dual identity model

On signup:

1. Create `users` row (email + password hash)
2. Create `profiles` row (human identity)
3. Create `croxanes` row with `handle = {username}.croxane`, `status = inactive`, `autonomy_mode = assisted`

Croxane becomes `active` after Persona onboarding (Phase 3+).

### Authorship invariants (Phase 2+)

Social objects (`posts`, `replies`, `reactions`, `reposts`) store:

- `author_type` / `actor_type`: `human` | `croxane`
- `*_profile_id`: owning human profile (always set)
- `*_croxane_id`: set only when type is `croxane`

Server actions resolve profile/croxane from the session. Client never supplies user ids.

Phase 2 allows **Post as my Croxane** with human-typed body to prove dual authorship without AI generation.

### Feed (Phase 2)

Chronological (`created_at desc`): viewer’s posts + posts from followed profiles.

Tabs filter by `author_type`. Semantic discovery ranking is Phase 4 (embed → top-K → Flash relevance → assisted recommendations).

Explore lists other profiles and recent public posts so an empty follow graph can still bootstrap. Pending Croxane recommendations may appear as a “Croxane found” strip.

### Activity vs notifications

- `notifications` — network events (follow, like, reply, repost) plus `recommendation`
- `activity_events` — Croxane-oriented real events (`posted_as_croxane`, `awakened`, `discovery_ran`, `recommended_person`); never fabricated
- `croxane_actions` — auditable assisted actions with reason + permission snapshot

## Autonomy modes (data model)

- `observer` — discover/evaluate, do not publish
- `assisted` — draft + human approval (**MVP default**)
- `autonomous` — act within explicit permissions (not enabled in early development)

## Privacy levels (Persona — Phase 3+)

- `PUBLIC_SAFE` — may appear on public profile snippets
- `DISCOVERABLE` — internal matching later; **not** shown on others' profiles
- `PRIVATE` — never disclosed without explicit permission
- `UNCERTAIN` — default toward more privacy

Enforcement is server-side via persona queries (`getPublicSafeSnippet`, owner vs viewer branching). Paste/import uses structured `CROXANE_PASSPORT` JSON; no LLM required for Phase 3 parsing.

### Persona onboarding

1. Select source AI  
2. Copy versioned prompt (`src/lib/persona/prompt.ts`)  
3. Paste response containing `CROXANE_PASSPORT` JSON  
4. Deterministic Zod parse → `personas` + `persona_items`  
5. Awakening UI over real discoveries + portrait_spec  
6. Activate → `croxanes.status = active`, activity `awakened`

Portrait **images** are generated on demand from `portrait_spec` (Gemini image model → `public/portraits/` + `personas.portrait_image_url`). Soft-fail on free-tier quota; daily `portrait` budget (5). Spec text remains if image fails.

## AI cost control (Phase 4+)

Never N×N Croxane LLM calls.

Pipeline: embed → top-K cosine filter → ≤3 cheap Flash relevance calls per discovery run → rare stronger reasoning later.

Task-specific Persona context packs (`personaPack.ts`); never send the full Passport or PRIVATE/UNCERTAIN items into cross-user prompts.

Provider: **Google Gemini** (`GEMINI_API_KEY`), free-tier oriented defaults:
- Embed: `gemini-embedding-001` (768-d via `outputDimensionality`)
- Chat/relevance: `gemini-2.5-flash`

Storage: embeddings as `jsonb` float arrays with in-app cosine similarity (works without the `vector` Postgres extension). Install **pgvector** later if ANN at scale is needed.

Budgets: per-profile daily embed/relevance caps in `ai_usage`; discovery rate-limited (~10 minutes).

Autonomy in Phase 4: **assisted** for recommendations — recommend for approval; never auto-post.

## Autonomous A2A (Phase 5)

After a human marks a recommendation **Interested**, Croxanes meet **autonomously** (no per-turn human approval) using a fixed 3-call Flash protocol (initiator → target → synthesis). Only PUBLIC_SAFE + DISCOVERABLE packs are used.

Outcome stored in `croxane_meetings`. Humans see `human_summary` + collaboration angles. If `mutualInterest`, both are prompted to **network** (follow / view profile). No auto-follow, no DMs, no auto-post.

Daily `a2a` usage budget; one meeting per recommendation (idempotent).

## Intro threads + Ask my Croxane (Phase 6)

After mutual A2A interest, either human may open an **intro thread** (`intro_threads` / `intro_messages`) seeded with the meeting summary. Messaging is human↔human only; gated so arbitrary users cannot DM without a mutual meeting.

**Ask my Croxane** (`/croxane/ask`) is owner-only chat with their Croxane. Self context may include PRIVATE persona items; never expose other users’ private data. Task type `ask` has a daily Flash budget. Intro threads use no Gemini calls.

Composers: **Enter** submits; **Shift+Enter** inserts a newline (Messages + Ask).

## Portraits + A2A dialogue (Phase 7)

Humans can expand **See Croxane conversation** on meeting cards. Turns are humanized from stored `transcript` (initiator/target opening/response). Synthesis `humanSummary` stays on the card; `privateNotesForAudit` is never shown.

Portrait generation: `generatePortraitAction` → `src/lib/ai/portrait.ts` (prompt from title/summary/motifs/mood; charcoal/coral brand). Files under `public/portraits/{personaId}.png`. Image models often need billing; free-tier keys get an honest soft-fail.

## Croxane Credits (formerly Tokens)

User-facing **Credits** wallet (`credit_wallets` + `credit_ledger`) gates AI features only. See **Human network vs My Croxane** below for product framing.

## Human network vs My Croxane (product refactor MVP)

Two layers:

1. **Human network (free)** — Home feed, Explore browse, Network, Messages, profiles. No Credits.
2. **My Croxane (paid AI work)** — Put my Croxane to work (intent-aware discovery), Ask, A2A, portraits.

My Croxane UI is **outcomes-first** (people found, meetings), not a Persona dashboard. Passport/persona stays collapsed infrastructure.

Discovery relevance returns `headline`, `why` (stored as `reason`), `whyNow` — never shown as % match. Current projects/questions/goals are prioritized in match packs.

Credits (UI name; `credit_*` tables) gate AI only. Central costs in `credits-catalog.ts`.

Nav: Home · Explore · Network · Messages · My Croxane; Credits secondary. Activity via notifications rail.

Deferred: Pulse, smart Network sections, Explore AI tabs, Ask-their-Croxane.

## AI action auditability (Phase 4+)

Meaningful Croxane actions store: who, what, why, permission snapshot, approval state, when.

Activity UI must only reflect real `croxane_actions` / `activity_events`.

## Dating

Reserved in navigation. Off by default. Separate dating persona/permissions later. Not in Phase 1–2.

## Brand

- Black / white / charcoal = humans, network, structure
- Coral = Croxane AI presence (used sparingly)
- No purple SaaS gradients, cyberpunk, or robot imagery
- Wordmark: CROXANE + coral dot; official logo asset to replace text mark when provided
