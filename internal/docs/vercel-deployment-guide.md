# Deploying Healthy Free Life to Vercel

This guide walks through deploying the Metabolic Reboot platform to Vercel, including all required services, environment variables, and post-deployment configuration.

## Prerequisites

Before deploying, you need accounts and credentials for:

| Service | Purpose | Where to sign up |
|---------|---------|------------------|
| **Vercel** | Hosting, serverless functions, cron jobs, blob storage | [vercel.com](https://vercel.com) |
| **Neon** | Serverless PostgreSQL database | [neon.tech](https://neon.tech) |
| **Resend** | Transactional email (magic links, notifications) | [resend.com](https://resend.com) |
| **Google Cloud Console** | OAuth 2.0 login (optional) | [console.cloud.google.com](https://console.cloud.google.com) |
| **membership.io** | Course/membership integration (optional, Scale plan) | [membership.io](https://membership.io) |

## Step 1 — Set Up Neon PostgreSQL

1. Create a new Neon project and database.
2. From the Neon dashboard, copy **two** connection strings:
   - **Pooled connection** (host contains `-pooler`) — used at runtime by the app.
   - **Direct connection** (no `-pooler`) — used for schema migrations.

The app connects with these options (`src/db/index.ts`):

- SSL required
- Max 10 connections, 20s idle timeout, 10s connect timeout
- Prepared statements disabled (required for Neon's connection pooler)

## Step 2 — Set Up Resend

1. Create a Resend account and add/verify your sending domain (e.g. `healthyfreelife.com`).
2. Generate an API key from the Resend dashboard.
3. This single key is used for both Auth.js magic-link emails and application transactional emails (invitations, weekly reminders, coach messages, module unlock notifications).

## Step 3 — Set Up Google OAuth (Optional)

1. In Google Cloud Console, create an OAuth 2.0 Client ID (Web application type).
2. Add authorized redirect URI: `https://<your-domain>/api/auth/callback/google`
3. Copy the **Client ID** and **Client Secret**.

If you skip this, users can still sign in via email/password credentials or magic link.

## Step 4 — Import Project in Vercel

1. In the Vercel dashboard, click **Add New → Project**.
2. Import the Git repository.
3. Vercel auto-detects the Next.js framework. The defaults are correct:
   - **Build Command:** `next build`
   - **Output Directory:** `.next`
   - **Install Command:** `npm install`
4. **Do not deploy yet** — configure environment variables first.

## Step 5 — Configure Environment Variables

In Vercel → Project → Settings → Environment Variables, add the following:

### Required

| Variable | Value | Notes |
|----------|-------|-------|
| `DATABASE_URL` | `postgresql://user:pass@ep-xxx-pooler.region.aws.neon.tech/dbname?sslmode=require` | Neon **pooled** connection string. Used by the app at runtime. |
| `DIRECT_DATABASE_URL` | `postgresql://user:pass@ep-xxx.region.aws.neon.tech/dbname?sslmode=require` | Neon **direct** connection string. Used by Drizzle Kit for migrations. Falls back to `DATABASE_URL` if not set. |
| `AUTH_SECRET` | *(generate)* | JWT signing secret. Generate with: `openssl rand -base64 32` |
| `AUTH_URL` | `https://your-domain.com` | Base URL for Auth.js callbacks. Must match your production domain. |
| `RESEND_API_KEY` | `re_xxxxxxxx` | Resend API key for all outbound email. |
| `CRON_SECRET` | *(generate)* | Shared secret for Vercel Cron job authorization. Generate with: `openssl rand -base64 32` |

### Required for File Uploads

| Variable | Value | Notes |
|----------|-------|-------|
| `BLOB_READ_WRITE_TOKEN` | *(from Vercel)* | Go to Vercel → Storage → Create Blob Store, then link it to the project. The token is auto-populated. Needed for course resource uploads (PDF, DOC, DOCX, XLS, XLSX — max 50 MB). |

### Optional — Google OAuth

| Variable | Value | Notes |
|----------|-------|-------|
| `AUTH_GOOGLE_ID` | *(from Google Cloud Console)* | OAuth 2.0 Client ID. |
| `AUTH_GOOGLE_SECRET` | *(from Google Cloud Console)* | OAuth 2.0 Client Secret. |

### Optional — Email Customization

| Variable | Value | Default |
|----------|-------|---------|
| `AUTH_RESEND_KEY` | `re_xxxxxxxx` | Falls back to `RESEND_API_KEY`. Only needed if you want a separate key for Auth.js magic links vs. app email. |
| `EMAIL_FROM` | `"Metabolic Reboot <noreply@yourdomain.com>"` | Auth.js magic links default to `noreply@healthyfreelife.com`; app emails default to `noreply@metabolicreboot.com`. Set this variable to use a single consistent sender across both. |

### Optional — membership.io Integration

| Variable | Value | Notes |
|----------|-------|-------|
| `MEMBERSHIP_IO_API_KEY` | *(from membership.io dashboard)* | Requires a Scale plan subscription. |
| `MEMBERSHIP_IO_BASE_URL` | `https://app.searchie.io/api/v2` | Override only if the API endpoint changes. This is the default. |
| `MEMBERSHIP_IO_HUB_ID` | *(your hub ID)* | Only needed for multi-hub setups. |

### Optional — Public/Branding

| Variable | Value | Default |
|----------|-------|---------|
| `NEXT_PUBLIC_APP_URL` | `https://your-domain.com` | `http://localhost:3000`. Used as a fallback when building invitation/registration URLs. |
| `NEXT_PUBLIC_APP_NAME` | `"Metabolic Reboot"` | Displayed in email templates and UI. |

> **Tip:** Variables prefixed with `NEXT_PUBLIC_` are embedded into the client-side JavaScript bundle at build time. All other variables are server-side only and never exposed to the browser.

## Step 6 — Deploy

1. Trigger the first deployment (Vercel deploys automatically on push, or click **Deploy** in the dashboard).
2. Vercel runs `npm install` then `next build`. No special build configuration is needed — `next.config.ts` uses framework defaults.

## Step 7 — Run Database Migrations

After the first deployment, run migrations to create all database tables. You have two options:

**Option A — Local machine (recommended for first deploy):**

```bash
# Ensure .env.local has DIRECT_DATABASE_URL pointing to Neon
npm run db:migrate
```

**Option B — Via Vercel CLI:**

```bash
vercel env pull .env.local        # Pull env vars from Vercel
npx drizzle-kit migrate           # Run migrations against production DB
```

The migration SQL files live in the `drizzle/` directory and are generated with `npm run db:generate`.

> **Important:** Drizzle Kit reads from `DIRECT_DATABASE_URL` first and falls back to `DATABASE_URL` (see `drizzle.config.ts`). Always use the direct (non-pooler) connection for migrations to avoid "prepared statement already exists" errors.

## Step 8 — Create the First Admin User

Use the included CLI script to create the initial admin account:

```bash
npm run db:create-user
```

This runs an interactive prompt (`scripts/create-user.ts` via tsx) that creates a user with the `admin` role directly in the database.

## Step 9 — Set Up Vercel Blob Storage

If you need file upload support for course resources:

1. In Vercel dashboard → Storage → click **Create Store** → choose **Blob**.
2. Link the blob store to your project.
3. Vercel auto-sets `BLOB_READ_WRITE_TOKEN` in the project's env vars.
4. Redeploy for the new token to take effect.

Uploads are stored with public access at paths like `resources/{moduleId}/{timestamp}-{filename}`.

## Step 10 — Verify Cron Jobs

The `vercel.json` at the project root defines five cron jobs that Vercel runs automatically:

| Job | Schedule (UTC) | Purpose |
|-----|----------------|---------|
| `/api/cron/weekly-reminders` | Monday 8:00 AM | Email users who haven't submitted weekly tracking |
| `/api/cron/inactive-alerts` | Daily 6:00 AM | Alert coaches about inactive users |
| `/api/cron/hec-decline-alerts` | Monday 7:00 AM | Alert coaches about declining HEC scores |
| `/api/cron/invitation-expiration` | Daily midnight | Expire pending invitations |
| `/api/cron/module-unlock-notifications` | Daily midnight | Notify users when new course modules unlock |

All cron endpoints verify `Authorization: Bearer <CRON_SECRET>` via the shared auth helper at `src/lib/cron/auth.ts`. Vercel sends this header automatically using the `CRON_SECRET` env var.

To verify they're working: Vercel dashboard → Project → Settings → Cron Jobs. You should see all five listed with their next run times.

> **Note:** Vercel Cron is available on Pro and Enterprise plans. On the Hobby plan, cron jobs run at most once per day.

## Step 11 — Configure Custom Domain (Optional)

1. Vercel → Project → Settings → Domains → Add your domain.
2. Update DNS records as instructed by Vercel (CNAME or A record).
3. Update `AUTH_URL` to match the new domain.
4. Update `NEXT_PUBLIC_APP_URL` to match.
5. If using Google OAuth, add the new domain's callback URL to your Google Cloud Console authorized redirect URIs.
6. Redeploy for the env var changes to take effect.

## Post-Deployment Checklist

- [ ] App loads at your Vercel URL / custom domain
- [ ] Sign-in works (credentials and/or magic link)
- [ ] Google OAuth redirects correctly (if enabled)
- [ ] Admin dashboard accessible at `/admin`
- [ ] File uploads work for course resources (if Blob is configured)
- [ ] Cron jobs appear in Vercel dashboard with correct schedules
- [ ] Emails send successfully (check Resend dashboard for delivery logs)
- [ ] Database tables exist (run `npm run db:studio` locally to inspect)

## Architecture Overview

```
                    ┌─────────────────┐
                    │   Vercel Edge    │
                    │   (Middleware)   │
                    │  Route protection│
                    └────────┬────────┘
                             │
              ┌──────────────┼──────────────┐
              │              │              │
     ┌────────▼──────┐ ┌────▼─────┐ ┌──────▼──────┐
     │  Next.js App  │ │ API Routes│ │ Cron Jobs   │
     │  (SSR/RSC)    │ │ /api/*   │ │ /api/cron/* │
     └────────┬──────┘ └────┬─────┘ └──────┬──────┘
              │              │              │
              └──────────────┼──────────────┘
                             │
          ┌──────────────────┼──────────────────┐
          │                  │                  │
   ┌──────▼──────┐   ┌──────▼──────┐   ┌───────▼──────┐
   │ Neon Postgres│   │   Resend    │   │ Vercel Blob  │
   │  (Database)  │   │   (Email)   │   │  (Storage)   │
   └─────────────┘   └─────────────┘   └──────────────┘
```

## Troubleshooting

| Symptom | Likely cause |
|---------|-------------|
| Build fails with "DATABASE_URL not set" | `DATABASE_URL` env var missing or not scoped to the correct environment (Preview/Production) |
| Auth redirects to `localhost` | `AUTH_URL` not set to production URL |
| Magic link emails not sending | `RESEND_API_KEY` missing, or sending domain not verified in Resend |
| Google OAuth "redirect_uri_mismatch" | Callback URL `https://domain/api/auth/callback/google` not added in Google Cloud Console |
| Cron jobs return 401 | `CRON_SECRET` not set, or doesn't match between Vercel config and env var |
| Cron jobs return 500 | `CRON_SECRET` env var not configured at all (check logs for "CRON_SECRET environment variable is not set") |
| File uploads fail | Blob store not linked to project, or `BLOB_READ_WRITE_TOKEN` missing |
| "Prepared statement already exists" | Using pooled `DATABASE_URL` for migrations. Use `DIRECT_DATABASE_URL` instead |
