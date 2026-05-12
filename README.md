# An AI-Based Framework for Interpreting Children’s Drawings and Supporting Behavioral and Creative Insights

**CENG 306 — Software Engineering Project**

## Website: https://swe.lunitom.com/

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

