# An AI-Based Framework for Interpreting Children’s Drawings and Supporting Behavioral and Creative Insights

**CENG 306 — Software Engineering Project**

**Repository:** [github.com/Aysaraa/drawing-stories](https://github.com/Aysaraa/drawing-stories)

---

## Drawing Stories (implementation)

A web platform where children (ages 3–10) upload their drawings. The system uses AI to produce non-clinical, observational insights for parents and a personalized story for the child.

## Project documentation (`@project-docs`)

Course and supplementary files live under **`@project-docs`** → repository path [`project-docs/`](./project-docs/).

| Path | Description |
|------|-------------|
| [@project-docs/1001_application_form.doc](./project-docs/1001_application_form.doc) | Application form |
| [@project-docs/1001_basvuru_formu_ek1_kaynaklar_31.07.2018.doc](./project-docs/1001_basvuru_formu_ek1_kaynaklar_31.07.2018.doc) | Application annex — resources |
| [@project-docs/CENG_306_SUNUM.pdf](./project-docs/CENG_306_SUNUM.pdf) | Course presentation (PDF) |
| [@project-docs/CENG_306_SUNUM.pptx](./project-docs/CENG_306_SUNUM.pptx) | Course presentation (PowerPoint) |
| [@project-docs/Supplementary_Project_Description.pdf](./project-docs/Supplementary_Project_Description.pdf) | Supplementary project description |

**Folder on GitHub:** [@project-docs → `main/project-docs`](https://github.com/Aysaraa/drawing-stories/tree/main/project-docs)

---

## Prerequisites

- Node.js 20 LTS (`cat .nvmrc`)
- pnpm 9+

## Setup

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment variables

```bash
cp .env.example .env.local
```

Edit `.env.local` and fill in all required values. See the table below.

### 3. Generate and apply database migrations

```bash
pnpm db:generate   # generates SQL migration files from schema.ts
pnpm db:migrate    # applies migrations, creates data/app.db
```

### 4. Seed initial admin user

```bash
SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD=YourStrongPass1! pnpm db:seed
```

> **Warning:** If you omit the env vars, dev-default credentials are used. Never run with defaults in production.

### 5. Start development server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | SQLite path, e.g. `file:./data/app.db` |
| `NEXTAUTH_URL` | Yes | Full URL of the app, e.g. `http://localhost:3000` |
| `NEXTAUTH_SECRET` | Yes | Random 32+ char string. Generate: `openssl rand -base64 32` |
| `ANTHROPIC_API_KEY` | Yes | Anthropic API key starting with `sk-ant-`. **Never expose to client.** |
| `GOOGLE_CLIENT_ID` | Yes | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Yes | Google OAuth client secret |
| `RESEND_API_KEY` | Yes | Resend API key starting with `re_` |
| `RESEND_FROM_EMAIL` | Yes | Verified sender email for Resend |
| `ENCRYPTION_KEY` | Yes | 64 hex chars (32 bytes). Generate: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `APP_ENV` | Yes | `development` \| `test` \| `production` |
| `APP_URL` | Yes | Same as `NEXTAUTH_URL` |
| `BACKUP_KEY` | No | Encryption key for database backups |
| `SENTRY_DSN` | No | Sentry DSN for error tracking |
| `TRUSTED_PROXY_COUNT` | No | Number of trusted reverse proxies (default: `1`) |

### Google OAuth setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
2. Create an OAuth 2.0 Client ID (Web application)
3. Add `http://localhost:3000/api/auth/callback/google` to Authorized redirect URIs
4. Copy Client ID and Client Secret to `.env.local`

---

## Common Commands

```bash
# Development
pnpm dev              # start dev server
pnpm build            # production build
pnpm start            # start production server

# Code quality
pnpm lint             # ESLint
pnpm typecheck        # TypeScript (no emit)
pnpm format           # Prettier (write)

# Database
pnpm db:generate      # generate migration from schema changes
pnpm db:migrate       # apply pending migrations
pnpm db:studio        # open Drizzle Studio (visual DB browser)
pnpm db:seed          # seed initial admin + system config

# Testing
pnpm test             # Vitest unit tests
pnpm test:e2e         # Playwright end-to-end tests
```

---

## Project Structure

```
app/
  (marketing)/        Landing, pricing, about
  (auth)/             Login, register, forgot/reset password, verify email
  (parent)/           Parent dashboard, children, reports
  (child)/            Child UI: upload, story playback
  (admin)/            Admin panel
  api/                API routes
lib/
  db/                 Drizzle schema + client + migrations
  auth/               Auth.js config + permission helpers
  ai/                 Anthropic client + versioned prompts
  rate-limit/         IP limiter + DB-backed quota
  crypto/             AES-256-GCM encryption + argon2id hashing
  storage/            File storage abstraction (local -> S3/R2 swap-in)
  validation/         Shared Zod schemas
  email/              Resend templates
  content-safety/     Image moderation, prompt-injection defense
  env.ts              Zod-validated env -- ALL env access goes here
  logger.ts           Pino structured logger with PII redaction
scripts/
  seed.ts             Create initial admin + system config
  backup.ts           Encrypted DB backup (Phase 8)
  purge-deleted.ts    Hard-delete cron (Phase 8)
```

---

## Security Notes

- All children's sensitive fields are AES-256-GCM encrypted at the application layer.
- EXIF metadata (including GPS) is stripped from all uploaded images.
- AI outputs use observational language only -- no clinical, diagnostic, or medical terms.
- Rate limiting is multi-layered: IP-based (in-memory) + per-user quota (DB) + global cost cap.
- All admin actions are written to an immutable audit log.

---

## Swapping Local Storage to S3/R2

The storage layer is behind an interface (`lib/storage/interface.ts`). To switch to S3 or Cloudflare R2:

1. Implement `DrawingStorage` in `lib/storage/s3.ts` (or `r2.ts`).
2. Update `lib/storage/index.ts` to export the new implementation.
3. Add the required env vars (`S3_BUCKET`, `AWS_ACCESS_KEY_ID`, etc.).

No other code needs to change.
