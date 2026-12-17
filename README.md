# Sidequest Website

Community website and CMS dashboard for **Sidequest Runners**, a running club in Jakarta.
*No pace. No pressure. Just run.*

The public site shows the weekly run, a gallery and club info. Organizers manage everything from a simple admin dashboard at `/admin`: weekly runs and registrations, hero slides, gallery, messages, users and site settings.

## Status

Planning is done, development has not started. The product requirements (PRD) and the UI/UX prototype are the source of truth for what to build.

## Tech stack

- Next.js (App Router) and TypeScript (strict mode)
- Tailwind CSS and shadcn/ui
- Neon Postgres (Drizzle or Prisma)
- Cloudflare R2 for images and videos
- Cloudflare Turnstile for form spam protection
- Resend for email (invites and password reset)
- Hosted on Vercel

## Repository rules

- `main` is the live site. Work on feature branches and merge through pull requests.
- There is one environment only (production). Test with draft items and delete test data before launch.
- TypeScript only. Run the type check and lint before every merge.
- Never commit secrets. Keys live in `.env.local` (ignored by git) and in the hosting dashboard.

## Environment variables

Copy `.env.example` to `.env.local` and fill in the values. The names are:

`APP_URL`, `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD`,
`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_PUBLIC`, `R2_BUCKET_ORIGINALS`, `R2_PUBLIC_URL`,
`EMAIL_API_KEY`, `EMAIL_FROM`, `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`

## Getting started

Setup steps will be added when the app is scaffolded.

## Roadmap

1. Foundation: admin login, site settings, media upload
2. Weekly run: registration form, registrations list, CSV export
3. Showcase: hero slides, gallery, video processing
4. Polish: messages inbox, invites, password reset, final checks
