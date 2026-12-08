# syntax=docker/dockerfile:1.7
#
# Production image for the Srabani portfolio (Next.js 15, standalone output).
#
#   Build (DATABASE_URL is a BuildKit secret: pages are pre-rendered from Neon at build time,
#   and the secret is never written into an image layer):
#     DATABASE_URL="postgresql://…" docker build \
#       --secret id=database_url,env=DATABASE_URL \
#       --build-arg NEXT_PUBLIC_SITE_URL=https://your-domain.com \
#       -t srabani-portfolio .
#
#   Run (runtime secrets come from an env file, never baked in):
#     docker run -p 3000:3000 --env-file .env.production srabani-portfolio
#
#   Migrate the database (separate target, run once per release):
#     docker build --target migrator -t srabani-portfolio-migrate .
#     docker run --rm --env-file .env.production srabani-portfolio-migrate
#
# See README → "Docker" for details.

ARG NODE_VERSION=22

# ─── base ────────────────────────────────────────────────────────────────────
FROM node:${NODE_VERSION}-alpine AS base
# libc6-compat: some prebuilt native binaries (e.g. sharp, used by next/image) expect glibc symbols.
RUN apk add --no-cache libc6-compat
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ─── deps: full install (dev deps are needed to build and to run migrations) ─
FROM base AS deps
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci --no-audit --no-fund

# ─── builder ─────────────────────────────────────────────────────────────────
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Public values are inlined into the browser bundle at build time, so they are build args.
ARG NEXT_PUBLIC_SITE_URL=http://localhost:3000
ARG NEXT_PUBLIC_TURNSTILE_SITE_KEY=
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL} \
    NEXT_PUBLIC_TURNSTILE_SITE_KEY=${NEXT_PUBLIC_TURNSTILE_SITE_KEY} \
    NEXT_OUTPUT=standalone

# The database URL is mounted only for this step (BuildKit secret) — not stored in any layer.
RUN --mount=type=secret,id=database_url \
    --mount=type=cache,target=/app/.next/cache \
    if [ -f /run/secrets/database_url ]; then export DATABASE_URL="$(cat /run/secrets/database_url)"; fi; \
    if [ -z "$DATABASE_URL" ]; then \
      echo "ERROR: DATABASE_URL is required at build time (pages are pre-rendered from the database)." >&2; \
      echo "       Pass it with: --secret id=database_url,env=DATABASE_URL" >&2; \
      exit 1; \
    fi; \
    npm run build

# ─── migrator: applies SQL migrations in /drizzle, then exits ────────────────
FROM base AS migrator
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY package.json tsconfig.json drizzle.config.ts ./
COPY drizzle ./drizzle
COPY src/db ./src/db
COPY src/types ./src/types
USER node
CMD ["node_modules/.bin/tsx", "src/db/migrate.ts"]

# ─── runner: the production server ───────────────────────────────────────────
FROM base AS runner
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# Standalone output: server.js + only the node_modules it actually uses.
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
# OG images read these fonts from disk at runtime (process.cwd()/assets/fonts).
COPY --from=builder --chown=node:node /app/assets ./assets

# Run as the unprivileged "node" user that ships with the image.
USER node
EXPOSE 3000

# Liveness only (no DB call) so a slow database doesn't restart a healthy container.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
