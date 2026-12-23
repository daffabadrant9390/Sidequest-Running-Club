---
paths:
  - "frontend/**"
---

# Frontend rules (Next.js, TypeScript)

These rules add to the root `CLAUDE.md`. The root rules on naming, quality gates and git still apply.

## Stack

- Next.js App Router, TypeScript in strict mode. No `any`. No `@ts-ignore` or `@ts-expect-error` without a one-line reason.
- Tailwind CSS for styling and shadcn/ui (Radix) for components. Sonner for toasts.
- Zustand for client-side UI state. React Hook Form and Zod for forms. TanStack Query (or Server Components) for data from the API.
- Jest, React Testing Library, user-event and MSW for tests.

## Structure

Use `pnpm` for every command (`pnpm install`, `pnpm dev`, `pnpm exec`, never `npx` or `npm`). The package manager is pinned in `package.json`.

Group by feature, not by file type. Layout, at the root of `frontend/` (the project was created without a `src/` folder, so keep it that way):

- `app/` routes, layouts and loading and error files only. Keep pages thin.
- `lib/` for shared helpers such as the API client (`lib/api/`).
- `features/<feature-name>/` with `components/`, `hooks/`, `stores/`, `api/`, `types/` and tests next to the code. Example features: `weekly-run`, `registration`, `gallery`, `hero-slides`, `admin-user-management`.
- `components/ui/` for the shadcn/ui components. Do not hand-edit them beyond styling tokens.
- Form controls: never use the browser's own `<select>`, `<input type="date">`, `<input type="time">`, `<input type="checkbox">` or `<input type="number">`. Use `SelectField`, `ComboboxField` (searchable list), `DateField`, `TimeField` and `CheckboxField` from `components/ui/`. They are built on Radix and follow the design tokens. Use a combobox when the list is long or people know what they are looking for (countries, people, runs). Every clickable element needs `cursor-pointer`.
- `design-tokens/` for colors, spacing, radius and motion values taken from the PRD design system.

Rules:
- Server Components by default. Add `'use client'` only for state, effects, browser APIs or event handlers, and keep that boundary as low in the tree as possible.
- One component per file, named after the component. Keep components small. If a component needs a long comment to explain, split it.
- Talk to the backend only through typed functions in a feature's `api/` folder. Parse every API response with Zod before using it. Never call `fetch` directly inside a component.
- Zustand is for UI state shared across components (open dialog, selected filter). Server data stays in TanStack Query or Server Components, never copied into a store.
- Do not store secrets. Only variables starting with `NEXT_PUBLIC_` reach the browser, and they must be safe to be public.

## UI and design

- Follow the prototype and the PRD design system: use the design tokens, never hard-coded colors or sizes.
- Every page works on mobile and desktop, in light and dark mode.
- **Every clickable or actionable element has `cursor: pointer`** (buttons, links, switches, tabs, cards that open something, file pickers, table rows that open). Disabled elements use `cursor: not-allowed`. Set it in the shared button and link styles so it cannot be forgotten, and check any new custom clickable element.
- Use real `<button>` and `<a>` elements. Never a clickable `<div>`.
- Every input has a visible label, clear error text, and a visible `:focus-visible` style. Text contrast meets WCAG AA.
- Toasts (Sonner): success, error and info for every submit, change and delete, as in the PRD. Desktop top-right, mobile top-center. Success lasts 4 seconds, errors stay until dismissed, Undo lasts 6 seconds.
- Motion: screen and tab changes fade and rise 8 px over 180 ms. Animate only `opacity` and `transform`. Respect `prefers-reduced-motion`.
- Images use `next/image` with the R2 public address. Always set width and height or a sized container so the layout does not jump.
- Show loading, empty and error states for every list and form. The "next run is being planned" state is required when there is no upcoming run.
- Registration form: closed when the run is full or its start time has passed. Show the closed panel instead of the form, and still handle the server saying "closed" on submit.

## Tests (Jest)

- Config: `next/jest`, `jsdom` environment, React Testing Library, `@testing-library/jest-dom`.
- Test files sit next to the code: `weekly-run-registration-form.test.tsx`.
- Query by role and label, the way a user finds things. Not by class name or test id unless nothing else works.
- Mock the network with MSW or by mocking the feature's `api/` functions. Never hit the real backend.
- Cover loading, success, validation error, server error and the closed or full states of the registration form.
- Coverage gate: 80% minimum (see root `CLAUDE.md`). Config files, `app/` boilerplate and shadcn/ui generated components may be excluded from coverage. Nothing else without asking.

## Commands (expected in `frontend/package.json`)

`dev`, `build`, `lint` (ESLint with `next/core-web-vitals`, typescript-eslint, jsx-a11y, Prettier, `--max-warnings 0`), `typecheck` (`tsc --noEmit`), `test`, `test:coverage`.
