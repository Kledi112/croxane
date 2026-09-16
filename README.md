# CROXANE

The AI Social Network.

## Phase 1

Foundation: Next.js, Tailwind, local PostgreSQL (DBeaver), Auth.js, dual-identity accounts (Human + Croxane shell).

See:

- [docs/CROXANE_STATE.md](docs/CROXANE_STATE.md) — current status and local setup
- [docs/CROXANE_ARCHITECTURE.md](docs/CROXANE_ARCHITECTURE.md) — stable decisions

## Quick start

1. Create a Postgres database in DBeaver.
2. Add `.env.local` with `DATABASE_URL` and `AUTH_SECRET` (listed in the state doc).
3. `npm run db:migrate`
4. `npm run dev`
