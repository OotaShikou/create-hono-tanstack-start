# my-app

(Describe in one line what this app does.)

## Run locally

[cloudflare] Prerequisites: Node.js 26.12 or later (the `cf` command requires it) and pnpm (`npm install -g pnpm`).
[server] Prerequisites: Node.js 26 or later and pnpm (`npm install -g pnpm`).

```bash
pnpm install
pnpm dev
```

- Web app: http://localhost:3000 (the sign-in screen appears. The first time, press the "Create an account" link below the button, enter an email address and a password, then press the "Create an account" button; this creates the account and signs you in)
- To stop, press Ctrl+C in the terminal that is running `pnpm dev`
- These two lines also work after you clone the repository from GitHub. The file that holds the local secrets is not tracked by git, so it does not exist right after a clone; if it is missing, `pnpm dev` creates it ("Local development" in the deploy target section)
- If a port clashes with another app on the same PC, change `WEB_PORT` (web app) and `API_PORT` (server) in `apps/api/src/limits.ts`. The web app port, the server port, and the default server URL all come from these two. If a port is already in use, it does not silently move to another one; it stops with a clear message
- [server] There is one exception. The port number written in `BETTER_AUTH_URL` in `.env` is not read from `limits.ts`, so changing `WEB_PORT` does not update it automatically. What goes out of sync, and how to line it up again, is described in "Local development" below
- [db-postgres] How the database runs locally is described in "Local database" in the "Database" section below. The port 54320 used by the local PostgreSQL can also clash with another app on the same PC, and then `pnpm dev` stops with `EADDRINUSE`. How to change it is described there too
- [cloudflare-sqlite] How the database runs locally is described in "Local database" in the "Cloudflare database (D1)" section below
- [node-sqlite] How the database runs locally is described in "Database on a Node.js server" in the "Deploy to a Node.js server" section below
- Mobile app (Expo): run `pnpm dev:mobile` in another terminal and scan the QR code that appears with Expo Go. The server URL, the scheme, and notes on Google and GitHub sign-in are in `apps/mobile/README.md`

## Common commands

| Command             | What it does                                                                                  |
| ------------------- | --------------------------------------------------------------------------------------------- |
| `pnpm dev`          | Runs the server and the web app (and the local database)                                      |
| `pnpm dev:api`      | Runs only the server                                                                          |
| `pnpm dev:web`      | Runs only the web app                                                                         |
| `pnpm dev:mobile`   | Runs the mobile app (Expo)                                                                    |
| `pnpm check`        | Checks types, lint rules (ESLint fails even on warnings), and formatting together             |
| `pnpm check:routes` | Builds the web app and checks that `routeTree.gen.ts` is up to date                           |
| `pnpm score`        | Measures a rough code score (4 items, passing score 80; `--json` for machine-readable output) |
| `pnpm e2e:web`      | Runs the E2E for the web app (Playwright; when you add or change behavior)                    |
| `pnpm e2e:mobile`   | Runs the E2E for the mobile app (needs Maestro and so on)                                     |
| `pnpm lint:fix`     | Fixes the lint rule violations that can be fixed automatically                                |
| `pnpm format`       | Formats the code                                                                              |
| `pnpm db:generate`  | Generates a migration from the table definitions                                              |
| `pnpm db:studio`    | Shows the contents of the local database in Drizzle Studio in the browser                     |

## Working with an AI

Open this folder in an AI tool (Claude Code, Codex, and so on) and describe what you want to build in plain language. The rules for how the app is built are in `CLAUDE.md` (`AGENTS.md` is a single line that tells the AI to read it), and the AI reads them and gets to work.

After the AI makes changes, you can verify them with `pnpm check` and `pnpm score`. The checks that run before a commit and before a push (husky) also stop commits and pushes that contain type, lint, or formatting errors. Unit tests are not included; check how the app behaves by running it for real (end to end; see "Checking behavior (E2E)" below).

## What it does

- You can create an account and sign in with an email address and a password (the Google and GitHub buttons appear only when you add their settings; see "Set up sign-in" below)
- A signed-in user can add and delete their own notes (this is a sample; build on it from here. See "Adding features" below)
- The "Hello World" at the top of the home screen is a value that arrives from the API (`GET /api/hello`) and is fetched with `useHello` from `@app/rpc`. It is a sample of a typed call (remove it when you replace the screen with your own)
- The web app uses shared components to handle all of these the same way: no double submit on a double press, a waiting indicator while sending, errors next to the fields (all fields at once), success notices, confirmation before deleting, confirmation before discarding unsaved input, loading skeletons, and empty states (see "Shared UI components" below)
- The web app's text is in Japanese and English and follows the browser's language
- Failure messages do not mention HTTP statuses or server logs (they are written for the people who use the app). For clues, look at the Network tab of the browser's developer tools and at the server log in the `pnpm dev` output
- The mobile app (Expo) offers the same sign-in and notes

## About the template

From here on, this describes the template (create-hono-tanstack-start) that this app was created from: its structure, rules, how to build on it, and how to deploy. Feel free to rewrite it to fit your app.

A template for apps built with TanStack Start and Hono RPC. It comes with sign-in (better-auth) and a database (Drizzle), and a signed-in user can add and delete their own notes. When you change what the server returns, autocompletion and type checking in the web app follow along automatically.

## What's included

| Location                          | Contents                                                                                                                                                                                                                                                                                     |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/api`                        | The server. Hono + Drizzle + better-auth. The same code runs on every deploy target. Dependencies are registered in `src/container.ts` (InferDI).                                                                                                                                            |
| `apps/web`                        | The web app. TanStack Start + Tailwind CSS v4 + shadcn/ui (default black-and-white colors; follows the device's light / dark setting). The sign-in screen and the notes screen                                                                                                               |
| `apps/mobile`                     | The mobile app (Expo). It uses the same `@app/rpc` and `@app/i18n` as the web app, and can read and write notes with the same sign-in. Details are in `apps/mobile/README.md`                                                                                                                |
| `e2e/web`                         | E2E for the web app (Playwright). Run it with `pnpm e2e:web`. See "Checking behavior (E2E)" below                                                                                                                                                                                            |
| `packages/rpc`                    | The shared entry point for calling the server: the Hono RPC client and TanStack Query hooks                                                                                                                                                                                                  |
| `packages/i18n`                   | The web app's text (Japanese and English). A missing English key fails the type check                                                                                                                                                                                                        |
| `tools/ts-diagnostic-filter`      | Hides the spurious error (TS2589) that Hono RPC's deep types cause, in the editor's display only                                                                                                                                                                                             |
| `tools/ensure-env.mjs`            | Creates the file that holds the local secrets before `pnpm dev` if it does not exist (it is not tracked by git, so it is missing right after a clone from GitHub)                                                                                                                            |
| `.vscode/`                        | Format and ESLint on save, and a type-check watch that starts when the folder is opened                                                                                                                                                                                                      |
| `CLAUDE.md` / `AGENTS.md`         | The rules for this repository, read by the AI                                                                                                                                                                                                                                                |
| `@hono/cli`                       | A tool for the AI to list the routes of the API and send requests to it without starting the server (the `hono` command; Cloudflare apps only; how to use it is in "Check without starting the server" in `CLAUDE.md`)                                                                       |
| ESLint / Prettier / husky / turbo | Local checks. Before a commit: types, formatting, comments, the boundary between the server and the web app, secrets slipping in, and forgotten migrations. Before a push: the same checks as CI (the web app build runs only when you touched the web app, `packages`, or `pnpm-lock.yaml`) |
| `.github/workflows/ci.yml`        | Runs only when changes reach `main` (so that pushes and pull requests during development do not use up the free GitHub Actions quota)                                                                                                                                                        |

## Set up sign-in

Sign-in uses [better-auth](https://www.better-auth.com/). With no setup, you can create an account with an email address and a password and sign in. Google and GitHub appear as buttons on the sign-in screen only if their settings are added to the server.

**Email address and password**: On the sign-in screen, press the "Create an account" link below the button, and the button changes to "Create an account". Enter an email address and a password and press that button; the account is created and you are signed in. From then on, enter your email address and password and press "Sign in". The password length is set by `PASSWORD_MIN` (8 characters) and `PASSWORD_MAX` (128 characters) in `apps/api/src/limits.ts`, and the server and the input field use the same values.

- Email address ownership verification (a confirmation email) and password reset are not included, because they need a service that sends email. To add them, use better-auth's `emailVerification` and the `sendResetPassword` option of `emailAndPassword`
- Anyone who has an email address can sign up. The same email address cannot be used to create an account twice
- The only protection against brute-force attacks is a rate limit on sign-in attempts and the computational cost of hashing passwords. The rate limit is better-auth's: for each user IP address, sign-in and account creation are limited to 3 attempts per 10 seconds. The counts are kept in the `rate_limit` table in the database (a table that better-auth uses, defined in `apps/api/src/db/schema/auth.ts`), so every machine sees the same count even when the deploy target spreads requests across many machines. The session check that runs every time the web app opens (`/get-session`) is not counted. The table stores users' IP addresses. better-auth deletes old rows while doing later counts, so no cleanup is needed
- Whether the rate limit applies depends on whether the server can tell the user's IP address. If the name of the header that carries the IP (`CLIENT_IP_HEADER`) is passed to the server, the limit always applies on a deployed server (one whose `BETTER_AUTH_URL` is not `localhost`) and never applies locally (`rateLimit` in `apps/api/src/auth.ts`). If it is not passed, the limit follows better-auth's default: it applies only when `NODE_ENV` is `production`, and the IP is read from `X-Forwarded-For` (the header is trusted only when it has a single value, so when a request has passed through several proxies, the count is not per user; everyone shares a single count). How each deploy target behaves today is described in its deploy target section
- The mobile app (Expo) uses the same sign-in (`apps/mobile/README.md`)

**Sign in with Google**:

1. In Google Cloud, go to "APIs & Services" → "Credentials" and create an OAuth client ID (application type: Web application). The authorized redirect URI is `<server URL>/api/auth/callback/google` (the local URL is in "Local development" in the deploy target section)
2. Put the client ID and client secret you get into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`

**Sign in with GitHub**:

1. In GitHub, go to Settings → Developer settings → OAuth Apps and create an OAuth App. The Authorization callback URL is `<server URL>/api/auth/callback/github` (the local URL is in "Local development" in the deploy target section)
2. Put the Client ID and Client secret you get into `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`

For either provider, set the values and restart the server, and the button appears.

**Sign-in endpoints**: Of the HTTP entry points that better-auth exposes, the web app of this sample uses only sign-up, sign-in, sign-out and the sign-in check (and the round trip for signing in with Google or GitHub). The endpoints that are not used are closed by giving `CLOSED_PATHS` in `apps/api/src/auth.ts` to better-auth's `disabledPaths`, and they answer 404. An endpoint left open without being used is a risk: for example, any signed-in person can add another Google or GitHub account to their user through `/link-social`, which becomes a way to stay in after a single stolen sign-in.

- The endpoints that are kept are `KEPT` in the E2E check `e2e/web/auth-surface.spec.ts`. That check confirms that every endpoint is in exactly one of `KEPT` and `CLOSED_PATHS`, and that a closed endpoint answers 404 even when signed in
- When you add a feature that needs an endpoint (changing the password, changing the name, deleting the account, connecting another service), move that endpoint from `CLOSED_PATHS` to `KEPT`. When better-auth is upgraded and new endpoints appear, `pnpm e2e:web` fails; put each new endpoint in `KEPT` if it is used and in `CLOSED_PATHS` if not
- The mobile app (Expo) also needs `/expo-authorization-proxy` to sign in with Google or GitHub, so that endpoint is kept as well
- Only `GET /reset-password/:token` is not closed. `disabledPaths` matches a path exactly, and this path contains `:`, so it cannot be closed. No password reset email is configured, so no token is ever created; whatever token is sent, it only returns to a trusted return URL with `?error=INVALID_TOKEN` (an untrusted return URL gets 403)

**When you add a feature to delete the account**: With better-auth's defaults, a signed-in person within a day of signing in can delete the account with a request that carries no password (even if the screen asks for the password, the server does not). When you open `/delete-user` with `user.deleteUser.enabled` set to `true`, also refuse a request that has no password, in `hooks.before`. An example (add it to `apps/api/src/auth.ts`):

```ts
import { APIError, createAuthMiddleware } from 'better-auth/api'

const requirePasswordToDelete = createAuthMiddleware(async (ctx) => {
  if (ctx.path === '/delete-user' && !ctx.body?.password)
    throw new APIError('BAD_REQUEST', { code: 'INVALID_PASSWORD', message: 'Invalid password' })
})
```

Pass it as `hooks: { before: requirePasswordToDelete }` in `betterAuth({ … })`.

Values the server reads:

| Name                                        | Meaning                                                                                                               |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `BETTER_AUTH_SECRET`                        | The secret that protects sign-in data. A random string of at least 32 characters. Required                            |
| `BETTER_AUTH_URL`                           | The URL where the server is deployed. If it is not set, the server runs as a local server on `localhost` (`API_PORT`) |
| `WEB_ORIGIN`                                | The web app's URL. Set it when the web app and the server are in different places                                     |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Values for signing in with Google                                                                                     |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | Values for signing in with GitHub                                                                                     |
| `CLIENT_IP_HEADER`                          | The name of the header that carries the user's IP. When it is set, the rate limit applies on a deployed server        |

Command to generate a secret: `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`

## Adding features

The files to touch when you replace the sample notes and greeting with your own feature are listed under "Files to touch when replacing the sample (notes) with your own feature" in `CLAUDE.md`.

**Add an API**

1. Write the database reads and writes in `apps/api/src/models/<name>.ts` (`<name>Model(db)` returns an object of functions), the shape that the API exposes in `apps/api/src/resources/<name>.ts`, and the Hono route in `apps/api/src/routes/<name>.ts` (the notes' `note.ts` / `notes.ts` are the sample; routes that require sign-in go through `requireUser`; the model is received with `c.var.di.get('<name>')`)
2. Register the model with one line in `apps/api/src/container.ts` (see "Add a dependency" below)
3. Add one line to the `.route()` calls in `apps/api/src/index.ts`
4. Write the TanStack Query hooks in `packages/rpc/src/features/<name>/` and export them from `packages/rpc/src/index.ts`
5. The web app calls those hooks from `@app/rpc`. The response types are inferred from the server, so do not write them by hand (importing `@app/api` or `hono/client` directly from the web app fails ESLint)
6. Add an E2E that goes through the new behavior to `e2e/web/` (the sample is `notes.spec.ts`; for a route that requires sign-in, also add a check to `guard.spec.ts` that it returns 401 without signing in; see "Checking behavior (E2E)" below)
7. The mobile app (Expo) can call the same hooks (the sign-in cookie is attached by `configureRpc` in `apps/mobile/App.tsx`)

**Add a dependency** (a model, something that calls an external API, and so on)

1. Add one line to `apps/api/src/container.ts`. Example: `.registerFactory('mailer', (c) => mailer(c.get('env')), ['env'], 'scoped')` (`['env']` lists the names of what this dependency uses. `env` is `Bindings`, and `db` is `env.db`)
2. In the route, write `c.var.di.get('mailer')` (the name shows up in autocompletion and the type comes from the registration, so you do not write it by hand)

Why it is built this way: (1) What each dependency uses is visible in one place, `container.ts`. (2) Dependencies are rebuilt for every request (`'scoped'`), so the same code works on deploy targets where the database and settings are passed in per request. The mechanism is [InferDI](https://inferdi.com) (no classes or decorators). The glue that opens and closes a scope for each request is the short middleware in `apps/api/src/scope.ts`; InferDI's Hono integration is not used (so it is not tied to a particular Hono version).

**Read response headers from a web app on a different origin**: The browser cannot read response headers such as `Content-Disposition` (the file name) unless you add the header name to `exposeHeaders` in the `cors` call in `apps/api/src/index.ts`.

**Add or change a table**: Edit `apps/api/src/db/schema/` and run `pnpm db:generate`, and a migration is created in `apps/api/migrations/`. If you commit without creating the migration, the pre-commit check blocks the commit. You can follow the "Database" section below to see how to apply it. When you replace the sample table with your own and have not deployed yet, you may delete `apps/api/migrations/` and recreate the first migration with `pnpm db:generate`. Reset the local database as well (how to do it is in the local database instructions, which the bullet in "Run locally" above that begins "How the database runs locally" points to. If an old migration is still applied, the new migration fails). After you have deployed, do not delete old migrations; add new ones.

**Add UI text**: Do not write UI text in code. Add a key to `packages/i18n/src/locales/ja/<section>.ts` and look it up with `t('section.key')`. Add the same to `en` (a missing key fails the type check). When there are 9 or more sections (`<section>.ts`), the import lists in `ja/index.ts` and `en/index.ts` are counted as duplication by `pnpm score` (up to 8 are not counted). In that case, merge several sections into one file.

**How the language is chosen**: The server picks the language from the request's `Accept-Language` header (only `ja` and `en`; `ja` if nothing matches; `i18nOfRequest` in `packages/i18n/src/index.ts`) and uses it for `<html lang>` and the `<head>` description. The browser starts from that `<html lang>` (`navigator.languages` only when it is missing). All current pages use `ssr: false`, so these two are the only things shown in the language the server chose. When you add a page whose body is rendered on the server (a page without `ssr: false`), follow these two rules.

- Look up text rendered on the server with `useTranslation()` or with the `t` of `match.context.i18n` in `head`, not with the module-level `t` (the `t` from `@app/i18n`). The module-level `t` is always Japanese on the server, so the text differs when an English browser re-renders it
- Do not switch the language of the shared i18next (`i18n` from `@app/i18n`) in the middle of a request. The server handles several requests at the same time in one process, so another language would leak into other requests. `apps/web/src/router.tsx` creates the per-request language with `cloneInstance` and passes it in

After you change the text used by a server-rendered page (`packages/i18n`), restart `pnpm dev` (the server side may keep the old text, and a hydration warning may appear once).

To check, run `pnpm dev`, send about 40 requests at the same time, alternating `curl -H 'Accept-Language: en'` and `ja`, and check that every response is entirely in its own language.

**Add a page**: After you add a file to `apps/web/src/routes/`, run `pnpm check:routes`. It builds the web app and regenerates the route list `apps/web/src/routeTree.gen.ts` (a generated file), so commit the resulting diff too (otherwise the pre-push check blocks the push). Also give the route's `head` a page title (`titleMeta`) (see "Shared UI components" below).

**Add a UI component**: shadcn/ui components are added to `apps/web/src/components/ui/` with `pnpm --filter @app/web exec shadcn add <name>`. Write styling with Tailwind utilities. How to add one in a shell run by an AI, and what to fix after adding it (`cn`), are described in `CLAUDE.md`.

**When adding or changing a screen (320 px wide)**: At a width of 320 px, on every screen (including the states that show an error or a confirmation box), measure that `document.documentElement.scrollWidth - window.innerWidth` is 0 or less and that the number of elements whose right edge exceeds `clientWidth` is 0 (excluding the screen-reader-only `sr-only` elements and fixed-position elements). Even when horizontal scroll is 0, some elements may still overflow beyond the screen. A button that holds long text should not have a fixed height (`h-auto min-h-11`) and should be able to wrap its text (`whitespace-normal`). Set `grid` columns with `grid-cols-1` (otherwise the columns grow to fit their contents, and at 320 px a card spills off the screen). When you add a pressable component to the header, show only the icon below 640 px width (`max-sm:size-10 max-sm:px-0`; hide the text with `max-sm:sr-only`).

## Checking behavior (E2E)

Unit tests are not included. Check how the app behaves by running it for real (end to end).

**The web app (Playwright)**: `pnpm e2e:web` uses the server (`pnpm --filter @app/api dev`) and the web app (`pnpm --filter @app/web dev`) if they are already running, starts them if not, and goes through the flows in `e2e/web/` with Chromium. There are three samples. `notes.spec.ts` creates an account → signs in again → adds a note → deletes it. `guard.spec.ts` checks that a person who is not signed in cannot open a protected page or the API (when you add a route that requires sign-in, add a check here that it returns 401 without signing in). `auth-surface.spec.ts` checks that every sign-in endpoint is either kept or closed, and that a closed endpoint answers 404 even when signed in (it fails when a new endpoint appears; see "Set up sign-in").

- The accounts used for a check are created with random email addresses. The template has no way to delete an account, so they stay in the local database (the notes are deleted during the check)
- The ports are `WEB_PORT` and `API_PORT` in `apps/api/src/limits.ts`. If another app is running on the same port, the check connects to that app, so change the ports or stop that app before you run it
- If the browser binary (Chromium) is missing, install it with `node_modules/.bin/playwright install chromium`. Install it again when you upgrade `@playwright/test` in `e2e/web/package.json`
- E2Es take time, so they do not run in the check before a push (husky) or in CI. Run them by hand when you add or change behavior

**The mobile app (Expo)**: It goes through the flows with Maestro (`pnpm e2e:mobile`). What to prepare and how to run it are in "Checking behavior (Maestro)" in `apps/mobile/README.md`.

**IDs of components**: An E2E finds components by ID, never by text (text breaks when the language or the wording changes). Put `data-testid` on pressable and input components (`<screen>-<component>`; on the sign-in screen, `login-email`). If you forget one, `pnpm lint` (the ESLint rule `local/test-ids`) stops it. The components it checks are listed in `TEST_ID_PARTS` in `eslint.config.mjs` (add a name when you add a component such as a shadcn one). It does not check `components/ui/`, `routeTree.gen.ts`, elements that pass their attributes with `{...props}`, or elements with `asChild`.

The components of the mobile app (`apps/mobile`) get a `testID` with the same value as the matching component of the web app (`login-email` is the same on both).

## Shared UI components

The web app uses shared components in `apps/web/src` to keep its handling of double presses, waiting, errors, and notices consistent. When you add a screen, use these components and it behaves the same way. The rules for AI are in the section of the same name in `CLAUDE.md`.

| Component                           | When to use it                                                                                                                                                                            | Location                                                               |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `useOnce`                           | Wraps a write submission (sends only once, even if the button is pressed twice quickly or Enter is hit repeatedly)                                                                        | `lib/once.ts`                                                          |
| `SubmitButton`                      | The submit button (while sending, it shows a spinner and a pending label such as "Adding…". Focus is not lost. On server-rendered pages it cannot be pressed until the page has hydrated) | `components/submit-button.tsx`                                         |
| `FormField`, `useFormError`         | Shows errors next to a field (when a required field is empty, and for input errors returned by the server. Errors appear on all fields at once, and focus moves to the first field)       | `components/form-field.tsx` and `lib/form-error.ts`                    |
| `PasswordInput`                     | The password field (with a show / hide toggle)                                                                                                                                            | `components/password-input.tsx`                                        |
| `notify`                            | Success notices, such as for something added or deleted                                                                                                                                   | `lib/notify.ts` (`<AppToaster />` is in `routes/__root.tsx`)           |
| `INLINE_ERROR`                      | Makes sure a failed write is always shown (attach it only to write hooks that already show the reason inside the screen; failures of hooks without it are shown as a notice)              | `packages/rpc/src/query.tsx` and `apps/web/src/router.tsx`             |
| `ConfirmBox`, `useDisclosure`       | Confirmation before deleting (when it opens, focus goes to "Cancel". Escape closes it, and when it closes, focus returns to the button that was pressed)                                  | `components/confirm-box.tsx` and `lib/disclosure.ts`                   |
| `useDiscardGuard`, `DiscardConfirm` | Confirmation before discarding unsaved input (on Cancel, Escape, moving to another page, going back, and reloading)                                                                       | `lib/discard.ts` and `components/discard-confirm.tsx`                  |
| `RowsPlaceholder`                   | A loading skeleton (the same height as a real row, so nothing shifts when the content appears)                                                                                            | `components/skeleton.tsx`                                              |
| `AppBrand`                          | The mark and the app name in the header (the mark is the first letter of the app name. Its color and shape are defined in one place, `lib/app-mark.ts`, and are the same as the tab icon) | `lib/app-mark.ts` and `components/app-brand.tsx`                       |
| `EmptyState`                        | When there are no items (a one-line description only; no frame, icon, or button)                                                                                                          | `components/empty-state.tsx`                                           |
| `ErrorText`, `LoadError`, `Loading` | Showing a failure, a failed fetch (with retry), and waiting                                                                                                                               | `components/error-text.tsx`, `load-error.tsx`, and `center-screen.tsx` |
| `pressed`                           | Checks for Enter and Escape (does not react to the Enter that confirms a Japanese IME conversion)                                                                                         | `lib/keys.ts`                                                          |
| `titleMeta`, `useDocumentTitle`     | The title of each screen (the screen's name and the app name)                                                                                                                             | `lib/app-title.ts` and `lib/document-title.ts`                         |
| `PAGE_WIDTH`                        | Aligns the width of the header content and the body (centered, 768px)                                                                                                                     | `lib/layout.ts`                                                        |

When you place a field on a server-rendered page (a page without `ssr: false`), make it keep text typed before hydration. Do not let React hold the value (do not pass `value`); give the field a `name` and read it from `FormData` on submit. If React holds the value, the typed text reverts to empty on the first re-render after hydration. The sample sign-in and notes screens use `ssr: false`, so their submit buttons can be pressed from the start.

A failed write is always shown. The `MutationCache` in `packages/rpc/src/query.tsx` passes the failure to the notice handler that `apps/web/src/router.tsx` registers (`notify.error`) (if none is registered, it logs to the console and never silently discards the failure). Only write hooks that already show the reason inside the screen (next to a field, in `ErrorText`, or in `ConfirmBox`) get `meta: INLINE_ERROR`, so the failure is not shown twice (the sample `useAddNote` and `useDeleteNote`). Both reads and writes use `networkMode: 'always'` because with TanStack Query's default (`'online'`), reads and writes are paused and wait while offline (no reason is shown), and after the connection returns, the queued writes are sent silently. With `'always'`, a request made offline fails immediately and the reason is shown.

In the mobile app (`apps/mobile`), `App.tsx` shows the same failure notice with `Alert`.

`components/ui/sonner.tsx` and `components/ui/textarea.tsx` are generated by shadcn. The rule that makes touch targets at least 40px tall on narrow screens (below 640px), the pointer cursor on clickable components, the focus ring on links, and the rule that sets the text of small buttons and notices to 14px are in `styles/globals.css`. So that Japanese text is not broken in the middle of a word, `<body>` (`routes/__root.tsx`) has `[word-break:auto-phrase]`. Notices appear at the top below 640px width and at the bottom right on wider screens (`components/app-toaster.tsx`).

## Push to GitHub

After `pnpm install`, make the first commit and turn this folder into a GitHub repository. Commit the `pnpm-lock.yaml` that `pnpm install` creates as well. GitHub CI and the deploy target's build both install dependencies from this lockfile.

```bash
git add -A && git commit -m "First commit"
gh repo create my-app --private --source . --push
```

`gh` is the GitHub CLI. It assumes you have installed it beforehand and signed in with `gh auth login`.

If you created an empty repository on GitHub first and created this app in the folder you cloned with `git clone` (so `origin` is already set), push with `git push -u origin main` instead of `gh repo create` (the first branch is named `main`).
