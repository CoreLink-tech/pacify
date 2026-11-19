# PACIFY

**Learn. Practise. Excel.**

Academic learning and computer-based testing platform for 100-level students of Delta State University (DELSU), Nigeria.

> PACIFY is an independent academic support product. It is not affiliated with or endorsed by Delta State University unless stated otherwise.

## Stack

| Layer | Technology |
|-------|------------|
| App | Next.js (App Router) + TypeScript + React |
| Auth | Clerk |
| Database | Turso (libSQL) + Drizzle ORM |
| UI | Tailwind CSS v4 + Lucide |
| Validation | Zod |
| Deploy target | Vercel |

## Features

- Clerk authentication + academic onboarding (faculty / department / level)
- Course library and topic lecture summaries
- Topic CBT practice with **server-side scoring**
- Semester subscription via **one-time activation codes** (₦6,000)
- Admin overview, academic structure, code generation
- First-semester science content (BIO / CHM / PHY / MTH 101)

## Setup

### 1. Install

```bash
npm install
cp .env.example .env.local
```

### 2. Configure `.env.local`

- Create a [Clerk](https://dashboard.clerk.com) application → paste keys  
- Create a [Turso](https://turso.tech) database → paste URL + token  
- Set a strong `ACTIVATION_CODE_SALT`  
- Optional: `SUPER_ADMIN_CLERK_ID` = your Clerk user id  

### 3. Database

```bash
npm run db:push
npm run db:seed
npm run db:seed:content
```

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Run production build |
| `npm run typecheck` | TypeScript check |
| `npm run db:push` | Push schema to Turso/local |
| `npm run db:seed` | Academic structure seed |
| `npm run db:seed:content` | Lecture notes + sample questions |

## Roles

| Role | Access |
|------|--------|
| `STUDENT` | Dashboard, courses, practice, subscription |
| `CONTENT_MANAGER` | Admin content areas |
| `ADMIN` | Students, codes, structure |
| `SUPER_ADMIN` | Full control (via `SUPER_ADMIN_CLERK_ID`) |

## Security notes

- Passwords are never stored (Clerk only)
- Activation codes stored as SHA-256 hashes
- CBT scores calculated only on the server
- Admin routes enforced with `requireAdmin()` on the server
- Rate limits on code redeem and code generation
- Security headers: `X-Frame-Options`, `X-Content-Type-Options`, etc.

## Deploy (Vercel)

1. Push repo to GitHub  
2. Import project in Vercel  
3. Add all env vars from `.env.example`  
4. Deploy  
5. Run `db:push` and seeds against production Turso (from CI or locally with prod URL)

## Project layout

```
src/
  app/           # Routes (student, admin, auth, landing)
  components/    # UI + feature components
  database/      # Schema, seed, content-seed
  lib/           # Auth, db, security, utils
  services/      # Business logic
  schemas/       # Zod schemas
```

## Licence

Private — CoreLink-tech / PACIFY.
