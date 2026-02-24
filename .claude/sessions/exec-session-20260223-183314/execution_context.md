# Execution Context

## Project Patterns
- Framework: Next.js 16.1.6 (App Router) with Turbopack; TypeScript strict; Node v25.3.0
- Styling: Tailwind CSS v4 + shadcn/ui (new-york style); npm
- Testing: Vitest v4.0.18, @testing-library/react, Playwright
- Database: Drizzle ORM v0.45.1 + postgres.js, PostgreSQL
- DB schema: src/db/schema/ (one file per entity, barrel in index.ts)
- Auth: Auth.js v5 JWT strategy, src/auth.ts, src/middleware.ts, src/lib/auth/
- Email: Resend + React Email in src/lib/email/
- Tracking: src/lib/tracking/ (weekly-assessment, body-measurement, meal-queries)
- Course: src/lib/course/ (queries, unlock logic, progress)
- Admin: src/lib/admin/ (user management service)
- Membership: src/lib/membership/ (API client, sync, queue)
- Resources: src/lib/resources/ (Vercel Blob storage)
- Notifications: src/lib/notifications/ + src/components/notifications/
- API pattern: auth() → validate → Drizzle query → JSON; upsert via onConflictDoUpdate
- Admin API: /api/admin/* with requireAdmin()
- Tracking API: /api/tracking/* with requireAuth()
- Course API: /api/course/* with requireAuth()
- Next.js 16 dynamic params are async: `{ params }: { params: Promise<{ id: string }> }`
- API error format: { error: { code, message, details[] } }

## Key Decisions
- Drizzle ORM; postgres.js; Vitest; JWT strategy (30-day maxAge)
- Vercel Blob for storage; Resend for email; React Email templates
- 30-second notification polling; repository pattern for external APIs
- Retry: 3 attempts, exponential backoff everywhere
- Generated DB columns (totalHec, totalVitality, totalInches) computed at DB level
- Week parsing: use Number.isNaN check (not || for 0 values)

## Known Issues
- Node.js v25 localStorage lacks clear() — jsdom polyfill needed
- React 19 + testing-library double-renders — use getAllBy* + [0]
- Radix UI onValueChange doesn't fire in jsdom
- DB mock needed (vi.mock("@/db")) for service tests importing db

## File Map
- src/auth.ts, src/middleware.ts: Auth config + route protection
- src/app/(app)/: App pages; src/app/auth/: Auth pages
- src/app/api/tracking/: weekly-assessment, body-measurement, meal (+ summary)
- src/app/api/course/: modules (list, [id], [id]/progress), progress
- src/app/api/admin/: invitations, users, resources/upload
- src/app/api/notifications/: CRUD + preferences
- src/lib/: auth/, email/, invitations/, tracking/, course/, admin/, membership/, resources/, notifications/
- src/components/: layout/, notifications/, profile/, course/, ui/
- src/db/schema/: 14+ entities (all core + auth + notification + course + membership-sync-queue + invitation-queue)
- src/contexts/: AuthProvider, NotificationProvider

## Task History (compacted)
### Waves 1-4 (Tasks 1-7, 17, 24-25, 27, 31-32): 13 PASS
- Foundation, auth, data models, features, integrations

### Wave 5a (Tasks 8, 10, 13, 28, 33): All PASS
- Weekly assessment API (36 tests); Body measurement API (34 tests); Meal tracking API (49 tests)
- Course module API with time-gating (702 total tests); Admin user management (19 tests)
- Key: tracking services in src/lib/tracking/, course in src/lib/course/, admin in src/lib/admin/
