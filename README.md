# An AI-Based Framework for Interpreting Children’s Drawings and Supporting Behavioral and Creative Insights

**CENG 306 — Software Engineering Project**

Repository: [github.com/Aysaraa/drawing-stories](https://github.com/Aysaraa/drawing-stories)


---

## Drawing Stories (implementation)

Drawing Stories is a web application for families. A parent account manages child profiles and uploaded drawings. The server runs on **Node.js** with **Next.js** (App Router). Text and image generation call **Google Gemini** using a server-only API key (`GEMINI_API_KEY`).

### Main features

1. **Drawing analysis** — Produces a structured, parent-facing report from an uploaded image. The wording is observational only; it is not a clinical or diagnostic tool.
2. **Story generation** — Builds a short story tied to the drawing (and related options where implemented). Output is stored for playback in the parent/child flows.
3. **Illustration / animation** — Generates visual assets from the drawing where that workflow is enabled in the product.

### Credits and administration

Usage of the Gemini-backed actions is tracked through **separate credit balances** (for example: analysis, story, illustration). A normal parent account must have sufficient credits before each paid action succeeds.

**Administrator** users do not consume these credits: they can run analysis, story, and illustration flows without deduction. For other accounts, an administrator assigns credits from the **Admin** area (per-user credit management). Grant history is recorded in the database.

---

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

- Node.js 20 (see `.nvmrc`)
- pnpm 9 or newer

## Setup

**1. Install dependencies**

```bash
pnpm install
```

**2. Environment file**

```bash
cp .env.example .env.local
```

Complete every variable marked as required in `.env.example`. The application validates environment variables at startup (`lib/env.ts`).

**3. Database**

```bash
pnpm db:generate   # optional: generate migrations after schema changes
pnpm db:migrate    # apply migrations; creates SQLite file under DATABASE_URL
```

**4. Initial administrator (development)**

```bash
SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD='YourStrongPassword1!' pnpm db:seed
```

If `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` are omitted, the seed script uses built-in development defaults. Do not rely on those defaults in any shared or production environment.

**5. Run locally**

```bash
pnpm dev
```

Application: `http://localhost:3000` (or the host/port shown in the terminal).

---

## Environment variables

Required and optional variables are defined in `.env.example`. The table below matches the current application checks.

| Variable | Required | Purpose |
|----------|----------|---------|
| `DATABASE_URL` | Yes | SQLite database URI, e.g. `file:./data/app.db` |
| `NEXTAUTH_URL` | Yes | Public base URL of the site (must match how users open it) |
| `NEXTAUTH_SECRET` | Yes | Secret for session signing; at least 32 characters |
| `GEMINI_API_KEY` | Yes | Google Gemini API key (server only; never `NEXT_PUBLIC_`) |
| `GOOGLE_CLIENT_ID` | Yes | Google OAuth client identifier |
| `GOOGLE_CLIENT_SECRET` | Yes | Google OAuth client secret |
| `RESEND_API_KEY` | Yes | Resend API key (`re_…`) |
| `RESEND_FROM_EMAIL` | Yes | From address verified in Resend |
| `ENCRYPTION_KEY` | Yes | 64 hexadecimal characters (32-byte AES key) |
| `APP_ENV` | Yes | `development`, `test`, or `production` |
| `APP_URL` | Yes | Canonical site URL (typically the same value as `NEXTAUTH_URL`) |
| `TRUSTED_PROXY_COUNT` | No | Forwarded-client parsing; default `1` behind one reverse proxy |
| `BACKUP_KEY` | No | Optional key for encrypted backups |
| `SENTRY_DSN` | No | Optional error reporting endpoint |

### Google sign-in (OAuth)

1. Open [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → APIs & Services → Credentials.  
2. Create an OAuth 2.0 Client ID (Web application).  
3. Add the redirect URI: `https://<your-host>/api/auth/callback/google` (and the `http://localhost:3000/...` variant for local testing).  
4. Copy the Client ID and Client Secret into `.env.local`.

---

## Commands

```bash
pnpm dev          # development server
pnpm build        # production build
pnpm start        # run production build (see package.json for exact entry)

pnpm lint
pnpm typecheck
pnpm format

pnpm db:generate
pnpm db:migrate
pnpm db:studio
pnpm db:seed

pnpm test
pnpm test:e2e
```

---

## Repository layout (summary)

| Area | Contents |
|------|----------|
| `app/(marketing)` | Public marketing pages |
| `app/(auth)` | Registration, login, password reset, e-mail verification |
| `app/(parent)` | Parent dashboard, children, drawing detail and reports |
| `app/(child)` | Child-facing flows (e.g. drawing, story) |
| `app/(admin)` | Administration UI |
| `app/api` | HTTP route handlers (auth, uploads, analysis, story, admin, etc.) |
| `lib/db` | Drizzle schema, client, migrations |
| `lib/auth` | Auth.js configuration and access helpers |
| `lib/ai` | Gemini client, prompts, analysis/story/illustration logic |
| `lib/crypto` | Password hashing and field-level encryption helpers |
| `lib/storage` | Local file storage; `interface.ts` defines the contract for other backends |
| `lib/validation` | Shared Zod schemas |
| `lib/email` | Outbound mail helpers (Resend) |
| `lib/env.ts` | Central environment parsing |
| `scripts/` | `seed.ts`, `backup.ts`, `purge-deleted.ts` |

---

## Security (short)

- Sensitive child fields are encrypted before persistence (application-level AES-GCM).  
- Uploaded images are processed without retaining location metadata from EXIF where stripping is applied in the pipeline.  
- Analysis text is written for parental context only; it must not be read as medical advice.  
- Administrative actions are logged for audit.  
- Rate limits and usage caps exist at several layers; see code and configuration for current behaviour.

---

## Optional: object storage

File persistence today uses the local implementation under `lib/storage/`. Replacing it with S3-compatible storage means implementing the `DrawingStorage` interface and wiring the new implementation plus its credentials into the application bootstrap (exact steps depend on the provider you choose).
