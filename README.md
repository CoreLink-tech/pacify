# PACIFY

**Learn. Practise. Excel.**

A complete university learning and computer-based testing (CBT) platform built for 100-level students of Delta State University (DELSU), Nigeria.

## Stack

- **Framework**: Next.js (App Router) + TypeScript
- **Auth**: Clerk
- **Database**: Turso (libSQL) + Drizzle ORM
- **UI**: Tailwind CSS v4 + Lucide icons
- **Validation**: Zod
- **Deployment target**: Vercel

## Getting started

1. Copy `.env.example` → `.env.local` and fill in Clerk + Turso credentials.
2. `npm install`
3. `npm run db:push` (or `db:migrate`) once Turso is configured.
4. `npm run dev`

## Project structure

```
src/
  app/           # Next.js App Router routes
  components/    # UI & feature components
  database/      # Drizzle schema + migrations
  lib/           # Auth, db client, utilities
  services/      # Business logic
  schemas/       # Zod schemas
  types/         # Shared types
```

## Current status

Phase 1 (Foundation) in progress:

- Design system (forest-green academic palette)
- Database schema (full academic + CBT + subscription model)
- Clerk middleware & auth pages
- Student dashboard & onboarding skeletons
- Landing page

See the master implementation prompt for the full roadmap (Phases 1–8).

## Important

PACIFY is an independent academic support platform. It is not affiliated with or endorsed by Delta State University unless otherwise stated.
