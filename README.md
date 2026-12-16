# Srabani — Portfolio ("Sketch → Code")

Next.js 15 · TypeScript · Tailwind v4 · Drizzle ORM · Neon Postgres · Cloudinary · Resend

> Status: all 8 build phases complete — see **Deploying to Vercel** below to go live.

## Quick start

```bash
npm install
cp .env.example .env.local      # then fill in values (see below)
npm run db:migrate              # apply SQL migrations in /drizzle
npm run db:seed                 # create the admin + sample content
npm run dev                     # http://localhost:3000
```

## Database (Neon)

1. Create a project at <https://console.neon.tech>.
2. **Dashboard → Connect**: copy the **pooled** connection string (host contains `-pooler`) into `DATABASE_URL`,
   and the **direct** one (toggle "Connection pooling" off) into `DATABASE_URL_UNPOOLED`.
3. Run `npm run db:migrate`, then `npm run db:seed`.

| Script | What it does |
| --- | --- |
| `npm run db:generate` | Generate a new SQL migration after editing `src/db/schema.ts` |
| `npm run db:migrate` | Apply pending migrations (uses the unpooled URL) |
| `npm run db:seed` | Create the admin if missing; seed sample content if tables are empty |
| `npm run db:seed -- --reset-admin` | Overwrite the admin's email/password from `.env.local` |
| `npm run db:seed -- --reset` | **Wipe all content** and re-seed (messages/analytics are kept) |
| `npm run db:studio` | Open Drizzle Studio to browse data |

## Admin account

There is exactly one admin, created by the seed from `ADMIN_EMAIL` / `ADMIN_PASSWORD`
(min 12 chars, stored only as a bcrypt hash, cost 12).

Type `/admin` in the browser (it is never linked publicly). Signed out → login screen;
signed in → redirected to `/admin/dashboard`.

**How the session works**
- Login sets an `httpOnly`, `SameSite=Lax` (and `Secure` in production) cookie containing an HS256
  JWT signed with `AUTH_SECRET`. "Remember me" makes it a 7-day cookie; otherwise it lasts until
  the browser closes (the token itself always expires after 7 days).
- `src/middleware.ts` rejects any `/admin/*` request without a valid token. Every admin page and
  Server Action also calls `requireAdmin()`, which re-checks the database.
- The token carries a fingerprint of the password hash, so **changing the password signs out
  every other session**.
- 5 failed logins per IP in 15 minutes → locked out for the rest of the window (`login_attempts` table).
  Error messages are always the generic "Invalid email or password".

**Change the admin password / email:** use **/admin/account** (requires the current password), or
update `.env.local` and run `npm run db:seed -- --reset-admin`.

**Locked yourself out?** Wait 15 minutes, or clear attempts in Drizzle Studio (`login_attempts` table).

## Admin panel

| Area | Path | Notes |
|---|---|---|
| Dashboard | `/admin/dashboard` | 30-day views chart, top pages and referrers, recent messages, content counts |
| Content | `/admin/{projects,achievements,experiences,ventures,events,skills,documents,blog,testimonials}` | List, create, edit, delete |
| Creative | `/admin/creative` | Upload, caption and reorder creative pieces; intro text. `/creative` and `/documents` return 404 and stay out of the menus until something is uploaded |
| Messages | `/admin/messages` | Inbox with search, unread/replied/archived; reply by email (`mailto:`) or WhatsApp (`wa.me`) |
| Hero photo | `/admin/hero` | Upload / replace / remove the home-page portrait, alt text, crop focus (top/centre/bottom), live preview. Empty → falls back to the Settings profile photo |
| Media library | `/admin/media` | Every upload; edit alt text, copy URL, delete |
| Settings | `/admin/settings` | Hero, bio, education, contact, socials, résumé PDF, accent colour, SEO |
| Account | `/admin/account` | Change email / password |

**Editing content**
- **Paste to upload:** every upload area (image/file fields, photo galleries, the media library,
  the rich-text image dialog) accepts Ctrl+V / ⌘V or its **Paste** button — screenshots, images
  copied in a browser, or files copied in Explorer/Finder. Paste goes to the area you last clicked
  or are hovering; pasting an image straight into the rich-text editor opens the image dialog
  (alt text still required). Pasted images upload to Cloudinary like any other file.
- Every content type is described once in `src/lib/admin/resources.ts`. The list, the form, the
  validation (Zod, used in the browser *and* on the server) and the save logic are generated from it.
  To add a field, add the column in `src/db/schema.ts`, run `npm run db:generate && npm run db:migrate`,
  and add one line to the resource's `sections`.
- Slugs fill in from the title as you type until you edit them by hand; the ↻ button regenerates them.
- **Draft / Published** and **Featured** switches sit in the form sidebar and in the list (click the badge or star).
- Drag rows by the handle to set the public order (keyboard: focus the handle, Space, arrows, Space).
- Select rows to publish, unpublish or delete several at once.
- **Ctrl/⌘ + S** saves. You're warned before leaving with unsaved changes.
- **Preview** opens the saved version of a draft through Next.js draft mode (`/api/preview`), with a
  yellow banner and an "Exit preview" link. Only a signed-in admin can turn it on.
- Saving refreshes the whole public site (pages, ⌘K search index, sitemap, OG images); pages
  rebuild on their next visit.

**Uploads (Cloudinary)**
- Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`. The browser uploads
  directly to Cloudinary with a short-lived signature from an admin-only Server Action; the secret
  never reaches the browser. Without the keys you can still paste image URLs.
- Images ≤ 10 MB, files ≤ 20 MB, under `portfolio/<folder>` in Cloudinary.
- Gallery photos need alt text before they can be added; cover images need it before saving.
- **Every upload is kept in the media library.** Removing a photo from a page, replacing a cover
  or deleting an item never deletes the file. Deleting from the library removes it from Cloudinary
  too, but is refused while the file is still used anywhere (cover, photos, document, settings,
  or an image inside rich text).
- PDFs: on free Cloudinary accounts, enable *Settings → Security → "Allow delivery of PDF and ZIP files"*
  or PDF links and previews will return 401.

**Page views** are counted by a tiny beacon (`/api/track`): path plus referring hostname only. No IP,
cookie or user agent is stored. Visits with Do Not Track or Global Privacy Control set, bots, and your
own visits while signed in are skipped.

## Contact & messaging

The contact form (`/contact`) is a Server Action (`src/app/(public)/contact/actions.ts`):

1. **Validation:** the same Zod schema (`src/lib/validations/contact.ts`) runs in the browser and on the server.
2. **Spam protection:**
   - A hidden honeypot field, plus a minimum fill time of 3 s. Bots get a fake "sent" and nothing is stored.
   - Optional Cloudflare **Turnstile**: set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`.
   - **Rate limits:** 3 messages per 10 minutes and 10 per day per IP, and 60 per hour site-wide.
     IPs are stored only as a keyed SHA-256 hash (`messages.ip_hash`).
3. **Inbox:** the message is saved to `messages` and appears in **/admin/messages**.
4. **Notifications, sent after the response** (via `after()`, so the visitor never waits on them):
   - **Resend** email to `CONTACT_TO_EMAIL` (or the Settings email). Reply-To is the sender, so pressing Reply just works.
   - A short confirmation to the sender. On purpose it repeats nothing they typed, so the form
     can't be used to send arbitrary text from your domain.
   - Optional **WhatsApp Cloud API** alert to your phone when `WHATSAPP_NOTIFY_ENABLED=true`.
     Create an approved message template for reliable delivery (see `.env.example`).
5. **"Prefer WhatsApp?"** asks for the sender's number, marks the message *via WhatsApp* in the inbox,
   and gives you a one-tap `wa.me` reply button there and in the notification email.

The email templates are React Email components in `src/emails/`.

## Tests

```bash
npm run typecheck                   # TypeScript, no emit
npm test                            # unit tests (Node's built-in runner via tsx) — no DB or network
npm run build && npm run test:e2e   # Playwright smoke tests (starts `next start` on :3100)
```

- `tests/unit/` — contact validation and the whole contact flow (`handleContact`, with injected
  fakes for the DB, rate limit, Turnstile and notifications), login/password rules, JWT sessions
  (tampering, wrong secret, expiry), open-redirect guard, slugs, rich text and the admin field engine.
- `e2e/public.spec.ts` — every public page renders (one `h1`, canonical, no console errors), 404,
  `/lab` hidden, skip link, theme toggle, ⌘K palette, mobile menu, no horizontal overflow on a
  phone, robots/sitemap, security headers, contact form validation and the bot time-trap.
- `e2e/admin-auth.spec.ts` — login redirects, generic errors, cookie flags, open-redirect guard.
  Reads `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env.local`, so keep them in sync with the real admin.

## Design lab (`/lab`)

A playground showing every animation primitive. It always works in `npm run dev`, returns 404 in
production unless `ENABLE_LAB=true`, is `noindex` and never appears in the sitemap or navigation.

## Deploying to Vercel

1. **Push to GitHub** and import the repo in Vercel (framework: Next.js, defaults are fine).
2. **Environment variables** (Production + Preview) — copy from `.env.local`, never commit them:
   - Required: `DATABASE_URL` (pooled), `DATABASE_URL_UNPOOLED`, `AUTH_SECRET` (48+ random chars,
     *different* from development), `NEXT_PUBLIC_SITE_URL` (e.g. `https://srabani.dev`, no trailing slash).
   - Uploads: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
   - Email: `RESEND_API_KEY`, `CONTACT_FROM_EMAIL` (verified domain), optional `CONTACT_TO_EMAIL`.
   - Optional: Turnstile keys, WhatsApp Cloud API vars. Leave `ENABLE_LAB` unset.
   - `ADMIN_EMAIL` / `ADMIN_PASSWORD` are only needed when seeding — don't add them to Vercel.
3. **Database** — from your machine, against the production database:
   `npm run db:migrate`, then `npm run db:seed` once (it creates the admin and sample content).
4. **Sign in** at `/admin` (bookmark it — it is never linked), then immediately:
   - Account → change the email to your real one and set a new strong password.
   - Settings → name, photo, bio, contact details, socials, resume PDF, accent colour, SEO.
   - Replace or delete the seeded sample content.
5. **Domain** — add it in Vercel → Domains, then update `NEXT_PUBLIC_SITE_URL` and redeploy
   (canonical URLs, sitemap, OG images and email links all use it).
6. **Resend** — verify the sending domain (SPF/DKIM DNS records) and send yourself a test
   message from `/contact`.
7. **Turnstile** (recommended) — add the production domain to the widget's hostnames.
8. **Search engines** — submit `https://<domain>/sitemap.xml` in Google Search Console.
9. **Check** — Lighthouse on `/`, `/projects` and a case study; test the contact form on a phone;
   share a project link in a chat app to confirm the OG image.

## Docker (any server or container host)

An alternative to Vercel: a small multi-stage image (Node 22 Alpine, Next.js standalone output,
runs as the non-root `node` user, built-in health check). Needs Docker with BuildKit (default in
Docker 23+) and, for `docker compose`, Compose 2.23+.

**1. Runtime settings** — copy `.env.example` to `.env.production` and fill it in (same variables as
Vercel, step 2 above). It is gitignored and excluded from the build context; it is only read when
the container starts.

**2. Build** — the build pre-renders pages from the database, so it needs `DATABASE_URL`. It's
passed as a BuildKit *secret*, so it is never stored in the image:

```bash
export DATABASE_URL="postgresql://…"            # PowerShell: $env:DATABASE_URL="postgresql://…"
docker build   --secret id=database_url,env=DATABASE_URL   --build-arg NEXT_PUBLIC_SITE_URL=https://your-domain.com   --build-arg NEXT_PUBLIC_TURNSTILE_SITE_KEY=…   -t srabani-portfolio .
```

`NEXT_PUBLIC_*` values are baked into the browser code at build time — rebuild after changing them.

**3. Migrate, then run**

```bash
docker build --target migrator -t srabani-portfolio-migrate .
docker run --rm --env-file .env.production srabani-portfolio-migrate      # once per release
docker run -d --name portfolio -p 3000:3000 --env-file .env.production --restart unless-stopped srabani-portfolio
```

Or with Compose (reads `NEXT_PUBLIC_SITE_URL` / `DATABASE_URL` from your shell for the build):

```bash
docker compose build
docker compose run --rm migrate
docker compose up -d web
```

**Health checks:** `GET /api/health` (liveness, used by the image's `HEALTHCHECK`) and
`GET /api/health?db=1` (also pings the database; 503 if it's unreachable) for load balancers.

**Notes**
- Put the container behind HTTPS (Caddy, Nginx, Traefik or your host's load balancer). The site
  sends HSTS, so serve it over HTTPS only.
- Behind a proxy, make sure it **sets** (overwrites) `X-Forwarded-For` with the real client IP — the
  login and contact rate limits use it.
- `/admin` sessions, uploads, email and WhatsApp work exactly as on Vercel; there is no local state
  to back up apart from the database (Neon) and Cloudinary.
- `next.config.ts` only switches to `output: "standalone"` when `NEXT_OUTPUT=standalone` (the
  Dockerfile sets it), so Vercel deployments are unaffected.

**Security notes:** admin routes are gated twice (edge JWT check + database check on every page
and action), sessions are HTTP-only/SameSite=Lax and invalidated when the password changes, login
and contact are rate-limited, uploads are signed server-side and limited to `portfolio/*` folders,
and every response sends `nosniff`, `X-Frame-Options: DENY`, HSTS, a strict referrer policy and a
restrictive `Permissions-Policy`.

## Placeholder images

Seed images are sketch-style SVGs in `public/seed`, regenerated with
`node scripts/generate-placeholders.mjs`. Replace them via the admin media library (Cloudinary).
