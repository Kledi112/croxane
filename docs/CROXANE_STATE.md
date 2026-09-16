# CROXANE State

Living project status. Update after every meaningful milestone.

## CURRENT PHASE

**Social Heart Phase 1** — Home as mixed social feed; My Croxane as living representative

## WHAT IS WORKING

### Core
- Auth, social feed, profiles, follows, Messages, Network, Explore
- Passport / Persona (privacy levels), A2A meetings, Ask my Croxane, portraits
- Credits wallet + shop UI (payments not wired)

### Social Heart Phase 1
- **Home** mixed feed: human/Croxane posts + Introduction + Croxanes met + Brought this + Discovery teaser
- Shared **social-language** copy (Activity + right rail); `discovery_ran` / `asked_croxane` hidden from user lists
- **My Croxane:** interest chips, what’s alive, what I know, looking for, recent activity; Persona still collapsed
- Put to work, Ask, People for you, meetings preserved
- Discovery returns **headline / WHY / WHY NOW** (no match %)
- Credits spend only on AI work

## WHAT IS MOCKED / DEFERRED

- Whop/Stripe payment fulfillment
- Explore For you / Opportunities rewrite (Phase 2)
- Mobile bottom nav + rail sheets (Phase 2)
- Smart Network sections (Reconnect, Relevant now)
- Croxane Pulse / coral animation states
- Ask another person’s Croxane
- Autonomous posting
- A2A agreed/disagreed schema fields

## DATABASE STATE

Recommendations: `headline`, `why_now` — migration `0008_petite_scarlet_witch.sql`  
Credits: `credit_wallets`, `credit_ledger` — `0007_legal_giant_girl.sql`  
Phase 1: **no new migrations** (feed aggregation is query-side)

### Required env

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Postgres |
| `AUTH_SECRET` | Auth.js JWT |
| `GEMINI_API_KEY` | Google AI Studio |

## NEXT 3 PRIORITIES

1. Explore living-discovery sections (Phase 2)
2. Mobile bottom nav + rail → sheets
3. Wire payments (Whop) for Credits

## IMPORTANT ARCHITECTURAL DECISIONS

See `docs/CROXANE_ARCHITECTURE.md`.
