# Sidequest Website

Community website and CMS dashboard for **Sidequest Runners**, a running club in Jakarta.
*No pace. No pressure. Just run.*

The public site shows the weekly run, a gallery and club info. Organizers manage everything from a simple admin dashboard at `/admin`: weekly runs and registrations, hero slides, gallery, messages, users and site settings.

## Status

Planning is done, development has not started. The product requirements (PRD) and the UI/UX prototype are the source of truth for what to build.

## Tech stack

- Frontend (`frontend/`): Next.js (App Router), TypeScript (strict mode), Tailwind CSS and shadcn/ui
- Backend API (`backend/`): Express and TypeScript (strict mode)
- Neon Postgres (Drizzle or Prisma), used by the backend
- Cloudflare R2 for images and videos
- Cloudflare Turnstile for form spam protection
- Resend for email (invites and password reset)
- Hosted on Vercel: two projects from this repository, one for `frontend/` and one for `backend/`
- Jest for unit tests in both apps, with at least 80% coverage

## Repository layout

- `frontend/` is the Next.js app: the public website and the `/admin` dashboard.
- `backend/` is the Express API: login, business rules and all database access.
- `CLAUDE.md` and `.claude/` hold the working rules for coding with Claude (naming, lint, tests, git) and the `/pr-creation` skill.

## Repository rules

- `master` is the live site. Work on feature branches and merge through pull requests.
- There is one environment only (production). Test with draft items and delete test data before launch.
- TypeScript only. Run lint (no warnings), the type check and the tests (coverage at least 80%) in each app before every merge.
- Never commit secrets. Keys live in each app's `.env.local` (ignored by git) and in the hosting dashboard of each project.

## Environment variables

Each app has its own file. Copy `frontend/.env.example` to `frontend/.env.local` and `backend/.env.example` to `backend/.env.local`, then fill in the values. The names are:

**Frontend:** `APP_URL`, `REVALIDATE_SECRET`, `MEDIA_ORIGIN_URL`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_R2_PUBLIC_URL`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`

**Backend:** `APP_URL`, `REVALIDATE_SECRET`, `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `SESSION_COOKIE_DOMAIN`, `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD`,
`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_PUBLIC`, `R2_BUCKET_ORIGINALS`, `R2_PUBLIC_URL`,
`EMAIL_API_KEY`, `EMAIL_FROM`, `TURNSTILE_SECRET_KEY`

## Getting started

Setup steps will be added when the app is scaffolded.

## Roadmap

1. Foundation: admin login, site settings, media upload
2. Weekly run: registration form, registrations list, CSV export
3. Showcase: hero slides, gallery, video processing
4. Polish: messages inbox, invites, password reset, final checks
