---
paths:
  - "backend/**"
---

# Backend rules (Express.js, TypeScript)

These rules add to the root `CLAUDE.md`. The root rules on naming, quality gates and git still apply.

## Stack

- Node.js LTS, Express, TypeScript in strict mode. No `any`. No `@ts-ignore` without a one-line reason.
- Zod for validation and environment checks. Drizzle ORM or Prisma for Neon Postgres (pick one when scaffolding and never mix them).
- Helmet, cors, express-rate-limit, pino for logging, argon2 or bcrypt for passwords, sharp for images, the AWS S3 SDK for Cloudflare R2, Resend for email.
- Jest with @swc/jest, Supertest for route tests, and PGlite (in-memory Postgres) for repository and route tests.

## Structure

Group by feature. Suggested layout under `backend/src/`:

- `features/<feature-name>/` with `<feature>-routes.ts`, `<feature>-controller.ts`, `<feature>-service.ts`, `<feature>-repository.ts`, `<feature>-schemas.ts` (Zod) and tests next to the code. Features: `authentication`, `weekly-runs`, `run-registrations`, `contact-messages`, `hero-slides`, `gallery`, `admin-users`, `site-settings`, `media-uploads`.
- `middleware/` for named middleware, such as `require-admin-role.ts`, `limit-login-attempts.ts`, `handle-errors.ts`.
- `database/` for the connection, schema and migrations.
- `configuration/` for loading and validating environment variables.
- `app.ts` builds the Express app and `server.ts` only starts it, so tests can import the app without opening a port.

Layers, one direction only (routes, controller, service, repository):
- Routes wire a path to a controller and its middleware. No logic.
- Controllers read the validated request and return the response. No business rules, no database calls.
- Services hold the business rules (closing registration, role changes, upload checks). They do not know about Express.
- Repositories are the only code that talks to the database.

## API conventions

- REST, JSON, paths in `kebab-case` and plural nouns: `/api/weekly-runs`, `/api/weekly-runs/:weeklyRunId/registrations`.
- Correct status codes: 200, 201, 204, 400, 401, 403, 404, 409, 422, 429, 500.
- One error shape everywhere: `{ "error": { "code": "REGISTRATION_CLOSED", "message": "..." } }`. Throw typed error classes from services and let the central error handler turn them into responses.
- Validate `body`, `params` and `query` with Zod (`parseWithSchema`) in the controller before anything is passed to the service.
- List endpoints that can grow (registrations, messages, gallery) are paginated.

## Security and rules that must hold

- Login is email and password only. Hash with argon2 or bcrypt. Sessions use an `httpOnly`, `secure`, `sameSite` cookie. Because the frontend and API are separate origins, set a strict CORS allow-list from an environment variable and add CSRF protection for state-changing requests.
- Roles are `admin` and `member`. Admin-only routes check the role on the server. Nobody can remove or demote themselves, and the last admin can never be removed or demoted.
- Rate-limit login, the registration form and the contact form.
- Verify the Cloudflare Turnstile token on the server for every public form. Tokens are single-use and expire after 300 seconds.
- Registration submit re-checks on the server that the run is published, not full and not started (in `Asia/Jakarta`). Count and insert inside one transaction so two people cannot take the last spot.
- Uploads go straight from the browser to R2 with short-lived presigned URLs created by this API. Check the file type and size limits from the PRD both when creating the URL and after upload. Photos are processed with sharp to at most 2400 px with EXIF and GPS data removed. Originals stay private.
- Validate environment variables with Zod on startup and fail fast if one is missing. Never log secrets.
- Migrations only through the migration tool, and never edit a migration that has already been applied. Name migrations by what they do (`add-registration-closed-at-to-weekly-runs`).

## Tests (Jest)

- Test files sit next to the code: `close-registration-when-full.test.ts`.
- Unit-test services with the repository mocked. Test routes with Supertest against the app from `app.ts`.
- **Never use the production `DATABASE_URL` in tests.** Use mocks, or a throwaway local Postgres. Tests must not need the internet. Mock R2, Resend and Turnstile.
- Cover the failure paths: invalid input, wrong role, unauthenticated, full quota, past start time, duplicate registration, oversized or wrong-type upload, rate limit.
- Coverage gate: 80% minimum (see root `CLAUDE.md`). Only generated code, `server.ts` and pure configuration may be excluded, and each exclusion must be explained.

## Package manager and TypeScript

- Use `pnpm` for every command (`pnpm exec`, never `npx`). The package manager is pinned in `package.json`.
- `typescript` is aliased to `@typescript/typescript6` so that typescript-eslint keeps working, and `tsc` (version 7) comes from `@typescript/native`. Do not "fix" this alias.
- Relative imports end in `.js` (for example `from './create-application.js'`). This is required by Node ESM.
- `src/index.ts` is the Vercel entry and default-exports the app. `src/start-local-server.ts` is only for local development. Do not add a `src/app.ts` or `src/server.ts` that Vercel could mistake for the entry.

## Commands (expected in `backend/package.json`)

`dev`, `start`, `lint`, `format:check` (ESLint with typescript-eslint, `--max-warnings 0`), `typecheck` (`tsc --noEmit`), `test`, `test:coverage`, plus scripts for migration and seeding the first admin.
