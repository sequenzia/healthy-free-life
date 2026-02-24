# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Healthy Free Life — Metabolic Reboot health/wellness platform built with Next.js 16.1.6 (App Router).

## Tech Stack

- **Framework:** Next.js 16.1.6 (App Router, Turbopack)
- **Language:** TypeScript (strict mode)
- **Styling:** Tailwind CSS v4 + shadcn/ui (new-york style)
- **Database:** PostgreSQL + Drizzle ORM v0.45.1 (postgres.js driver)
- **Auth:** Auth.js v5 (next-auth@beta) with JWT strategy — Credentials, Magic Link (Resend), Google OAuth
- **Email:** Resend SDK + React Email templates
- **File Storage:** Vercel Blob (@vercel/blob)
- **Charts:** Recharts
- **Drag-and-Drop:** @dnd-kit
- **Testing:** Vitest (unit/component), Playwright (E2E)
- **Package Manager:** npm
- **Node:** v25.3.0
- **Deployment:** Vercel

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── (app)/              # Authenticated app pages (dashboard, trackers, course, profile, admin)
│   ├── auth/               # Auth pages (sign-in, register, error, verify-request)
│   └── api/                # API routes (tracking/, course/, admin/, cron/, notifications/)
├── components/
│   ├── layout/             # App shell (sidebar, mobile nav, header)
│   ├── ui/                 # shadcn/ui components
│   ├── trackers/           # HEC, measurements, vitality, meals tracker UIs
│   ├── dashboard/          # User dashboard charts and cards
│   ├── course/             # Course module views and resource list
│   ├── notifications/      # Bell, notification center, preferences
│   ├── profile/            # User profile components
│   ├── aim/                # AIM scenario display, decision tree
│   └── admin/              # Admin-specific components (cohort dashboard)
├── contexts/               # React contexts (auth, notifications)
├── db/
│   ├── schema/             # Drizzle entity schemas (one file per entity)
│   ├── index.ts            # Database connection
│   └── __tests__/          # Schema tests
├── lib/
│   ├── auth/               # Auth utilities (passwords, lockout, routes, session)
│   ├── email/              # Resend client, templates
│   ├── tracking/           # Tracking services (weekly-assessment, body-measurement, meals, compliance, AIM, dashboard)
│   ├── course/             # Course module queries and unlock logic
│   ├── admin/              # Admin services (users, cohort analytics, alerts, course CMS)
│   ├── invitations/        # Invitation token management and registration
│   ├── membership/         # membership.io API integration
│   ├── resources/          # File upload/download (Vercel Blob)
│   ├── notifications/      # Notification queries
│   ├── aim/                # AIM modification steps and decision tree data
│   └── cron/               # Vercel Cron job services
└── types/                  # TypeScript type definitions
drizzle/                    # Migration SQL files
e2e/                        # Playwright E2E tests
```

## Key Commands

```bash
npm run dev          # Start dev server (Turbopack)
npm run build        # Production build
npm run lint         # ESLint
npm test             # Vitest (unit + component tests)
npm run test:watch   # Vitest watch mode
npm run test:e2e     # Playwright E2E tests
npm run db:generate  # Generate Drizzle migrations
npm run db:migrate   # Run migrations
npm run db:push      # Push schema to DB
npm run db:studio    # Drizzle Studio
```

## Key Patterns

- **API routes:** `auth() → validate → Drizzle query → JSON response`
- **Admin API:** `/api/admin/*` with `requireAdmin()` in route handlers
- **Tracking API:** `/api/tracking/*` with `requireAuth()`
- **Upsert:** `onConflictDoUpdate` with composite unique index targets
- **Testing:** Vitest + `vi.mock("@/db")` for service tests; `@testing-library/react` for component tests
- **DB schema:** One file per entity in `src/db/schema/`, barrel export in `index.ts`
- **Error format:** `{ error: { code, message, details[] } }`
- **Retry pattern:** 3 attempts with exponential backoff (email, membership.io, etc.)

## Known Quirks

- Node.js v25 built-in `localStorage` lacks `clear()` — needs polyfill in jsdom tests
- React 19 + @testing-library/react double-renders in jsdom — use `getAllBy*` + `[0]`
- Next.js 16 dynamic route params are async: `{ params }: { params: Promise<{ id: string }> }`
- Drizzle API differences from docs: `primary` not `isPrimaryKey`, `PgDateString` not `PgDate`

## Enabled Claude Plugins

- `frontend-design` — for building UI components/pages
- `typescript-lsp` — for type checking and IDE features
- `playwright` — for browser automation and testing
- `vercel` — for deployment

## Conventions

- Use Conventional Commits: `type(scope): description`
- Fetch latest docs via Context7 before implementing with external libraries
