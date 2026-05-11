# ─── Stage 1: deps ────────────────────────────────────────────────────────────
# Install all dependencies and compile native modules for node:22-alpine (musl).
#
# We force pnpm to use a HOISTED (flat, npm-style) node_modules instead of its
# default symlink-tree. This is the single most reliable way to make native
# modules + their transitive deps (better-sqlite3 → bindings → file-uri-to-path,
# sharp → @img/sharp-* + detect-libc + semver) survive `COPY --from=` between
# Docker stages. With hoisted layout, every package — direct or transitive —
# lives at `node_modules/<name>/` and contains real files (no symlinks).
FROM node:22-alpine AS deps
RUN apk add --no-cache libc6-compat python3 make g++
RUN corepack enable
WORKDIR /app

COPY package.json pnpm-lock.yaml ./

# `--ignore-scripts` skips lifecycle scripts (husky, pnpm build-approval, etc.).
# We then explicitly rebuild only the native modules that actually need it.
RUN echo "node-linker=hoisted" > .npmrc \
 && npm install -g node-gyp \
 && pnpm install --frozen-lockfile --ignore-scripts \
 && npm rebuild better-sqlite3 sharp \
 && cd node_modules/argon2 && node-gyp rebuild && cd /app

# ─── Stage 2: builder ─────────────────────────────────────────────────────────
FROM node:22-alpine AS builder
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/.npmrc       ./.npmrc
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
# Limit Node.js heap to 1.5 GB per process — prevents OOM during next build
# on servers with ≤16 GB RAM. Combined with cpus:2 in next.config.ts this
# keeps peak build memory under ~6 GB total.
ENV NODE_OPTIONS=--max-old-space-size=1536

# ── Dummy build-time env values ───────────────────────────────────────────────
# lib/env.ts validates all env vars at module-init time during `next build`.
# These dummy values satisfy validation — real secrets are injected by Coolify
# at container start and are NEVER baked into the image.
ENV DATABASE_URL=file:/tmp/build.db \
    NEXTAUTH_URL=https://placeholder.example.com \
    NEXTAUTH_SECRET=build-time-placeholder-secret-at-least-32-chars!! \
    GEMINI_API_KEY=build-time-placeholder-key-123 \
    GOOGLE_CLIENT_ID=build-placeholder-client-id \
    GOOGLE_CLIENT_SECRET=build-placeholder-client-secret \
    RESEND_API_KEY=re_build_placeholder_000 \
    RESEND_FROM_EMAIL=build@placeholder.example.com \
    ENCRYPTION_KEY=0000000000000000000000000000000000000000000000000000000000000000 \
    APP_ENV=production \
    APP_URL=https://placeholder.example.com \
    TRUSTED_PROXY_COUNT=1

RUN node_modules/.bin/next build

# ─── Stage 3: runner ──────────────────────────────────────────────────────────
FROM node:22-alpine AS runner
RUN apk add --no-cache libc6-compat
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs \
 && adduser  --system --uid 1001 nextjs

# Next.js standalone output + static assets + public files
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static     ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public           ./public

# ── Native module overlay ─────────────────────────────────────────────────────
# Next.js standalone traces `serverExternalPackages` only for their .node binaries
# (via outputFileTracingIncludes), not the full JS source. So we overlay the
# complete packages from the deps stage. With hoisted layout these are real
# directories at top-level — no symlink resolution headaches.
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/better-sqlite3   ./node_modules/better-sqlite3
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/sharp            ./node_modules/sharp
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/argon2           ./node_modules/argon2
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/bindings         ./node_modules/bindings
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/file-uri-to-path ./node_modules/file-uri-to-path
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/detect-libc      ./node_modules/detect-libc
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/semver           ./node_modules/semver
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/@img             ./node_modules/@img

# Migration files + runner script — executed by the entrypoint before first start.
# migrate-prod.mjs uses only `better-sqlite3` at runtime (already overlaid above).
COPY --from=builder --chown=nextjs:nodejs /app/lib/db/migrations       ./lib/db/migrations
COPY --from=builder --chown=nextjs:nodejs /app/scripts/migrate-prod.mjs ./scripts/migrate-prod.mjs

# Entrypoint: runs DB migrations then starts the server
COPY --chown=nextjs:nodejs docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x docker-entrypoint.sh

# Persistent volumes — mount these in Coolify so data survives container restarts:
#   /app/data    → SQLite database file
#   /app/storage → uploaded drawings and AI-generated images
RUN mkdir -p /app/data /app/storage \
 && chown nextjs:nodejs /app/data /app/storage

USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

ENTRYPOINT ["./docker-entrypoint.sh"]
