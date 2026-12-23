# Deploying to Vercel

Two Vercel projects from the same GitHub repo: `backend` (Express) and `frontend` (Next.js).
The browser only talks to the frontend; the frontend sends `/api/*` to the backend, so the
login cookie stays on one address.

## 1. Backend project

1. Vercel, Add New, Project, pick the repo. Set **Root Directory** to `backend`. Vercel finds
   `src/index.ts` and builds with pnpm on its own.
2. Environment variables (Production):
   - `APP_URL`: the address of the frontend project, for example `https://sidequest.vercel.app`.
     Not known yet? Put a placeholder, deploy, then fix it after step 2 and redeploy.
   - `DATABASE_URL`: the pooled Neon connection string (host ends in `-pooler`).
   - `AUTH_SECRET`: 32 or more random characters.
   - `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_PUBLIC`,
     `R2_BUCKET_ORIGINALS`, `R2_PUBLIC_URL`.
   - `REVALIDATE_SECRET`: 32 or more random characters, the same value as on the frontend.
   - Leave `SESSION_COOKIE_DOMAIN` out (no custom domain).
3. Deploy, then open `https://<backend>.vercel.app/api/health`. It must answer `{"status":"ok"}`.

## 2. Frontend project

1. Add New, Project, same repo, **Root Directory** `frontend`.
2. Environment variables (Production):
   - `BACKEND_URL`: the backend address, for example `https://sidequest-api.vercel.app` (no slash at the end).
   - `REVALIDATE_SECRET`: the same value as on the backend.
   - `NEXT_PUBLIC_SITE_URL`: optional, the public address of the site. Without it the Vercel
     production address is used.
3. Deploy. Set `APP_URL` on the backend to this address if you used a placeholder, and redeploy the backend.

## 3. Check

- `/` shows the hero and gallery from the database.
- Log in at `/admin/log-in`, change a hero slide or gallery item, open the public page: the change is there at once.
- Open `/sitemap.xml` and `/robots.txt`.

## Notes

- Deploy the backend first. Without it the public pages show their fallback content, but images
  are not affected because they load straight from R2.
- Never paste secret values in chat, tickets or commits. Fill them in only in the Vercel dashboard
  and in each app's git-ignored `.env.local`.
- Database migrations and the first admin seed run from your computer, not from Vercel.
