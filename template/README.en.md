# my-app

(Describe in one line what this app does.)

## Run locally

Prerequisites: Node.js 26 or later and pnpm (`npm install -g pnpm`).

```bash
pnpm install
pnpm dev
```

- Web app: http://localhost:3000 (the number is `WEB_PORT` in `apps/api/src/limits.ts`. The sign-in screen appears. The first time, press the "Create an account" link below the button, enter an email address and a password, then press the "Create an account" button; this creates the account and signs you in)
- To stop, press Ctrl+C in the terminal that is running `pnpm dev`
- These two lines also work after you clone the repository from GitHub. The file that holds the local secrets is not tracked by git, so it does not exist right after a clone; if it is missing, `pnpm dev` creates it ("Local development" in the deploy target section)
- If a port clashes with another app on the same PC, change `WEB_PORT` (web app) and `API_PORT` (server) in `apps/api/src/limits.ts`. The web app port, the server port, and the default server URL all come from these two. If a port is already in use, it does not silently move to another one; it stops with a clear message
- [cloudflare] `pnpm dev` starts the web app first, and the server (API) starts after the local database is prepared. To see whether the server is up, wait until `http://localhost:<API_PORT number>/api/health` returns 200 (until then, calling the server from the web app does not connect)
- [server] `pnpm dev` starts the web app first, and the server (API) starts after the local database is prepared. To see whether the server is up, wait until `http://localhost:<WEB_PORT number>/api/health` (the same place as the web app) returns 200 (until then, calling the server from the web app does not connect)
- [server] There is one exception. The port number written in `BETTER_AUTH_URL` in `.env` is not read from `limits.ts`, so changing `WEB_PORT` does not update it automatically. What goes out of sync, and how to line it up again, is described in "Local development" below
- [db-postgres-pglite] How the database runs locally is described in "Local database" in the "Database" section below. The port 54320 used by the local PostgreSQL can also clash with another app on the same PC, and then `pnpm dev` stops with `EADDRINUSE`. How to change it is described there too
- [aws] How the database runs locally is described in "Local database (the RDS on Floci)" in the "Deploy to AWS" section below. Docker (Docker Desktop or similar) is required. The first `pnpm dev` prepares Floci and the AWS parts, so it takes 2 to 3 minutes
- [cloudflare-sqlite] How the database runs locally is described in "Local database" in the "Cloudflare database (D1)" section below
- [node-sqlite] How the database runs locally is described in "Database on a Node.js server" in the "Deploy to a Node.js server" section below
- Mobile app (Expo): run `pnpm dev:mobile` in another terminal and scan the QR code that appears with Expo Go. The server URL, the scheme, and notes on Google and GitHub sign-in are in `apps/mobile/README.md`

## Common commands

| Command             | What it does                                                                      |
| ------------------- | --------------------------------------------------------------------------------- |
| `pnpm dev`          | Runs the server and the web app (and the local database)                          |
| `pnpm dev:api`      | Runs only the server                                                              |
| `pnpm dev:web`      | Runs only the web app                                                             |
| `pnpm dev:mobile`   | Runs the mobile app (Expo)                                                        |
| `pnpm check`        | Checks types, lint rules (ESLint fails even on warnings), and formatting together |
| `pnpm check:routes` | Builds the web app and checks that `routeTree.gen.ts` is up to date               |
| `pnpm routes`       | Builds the web app and regenerates `routeTree.gen.ts`                             |
| `pnpm score`        | A rough code score (4 items, passing score 80; `--json` for machines)             |
| `pnpm deploy:ready` | Shows what a person still has to do before deploying (such as secrets)            |
| `pnpm g`            | The generator (`pnpm g crud` adds a feature from the table to the screen)         |
| `pnpm g plan`       | Writes the sheet that says what to build (`docs/plan.md`)                         |
| `pnpm e2e:web`      | Runs the E2E for the web app (Playwright; when you add or change behavior)        |
| `pnpm e2e:mobile`   | Runs the E2E for the mobile app (needs Maestro and so on)                         |
| `pnpm lint:fix`     | Fixes the lint rule violations that can be fixed automatically                    |
| `pnpm format`       | Formats the code                                                                  |
| `pnpm db:generate`  | Generates a migration from the table definitions                                  |
| `pnpm db:studio`    | Shows the contents of the local database in Drizzle Studio in the browser         |

## Working with an AI

Open this folder in an AI tool (Claude Code, Codex, and so on) and describe what you want to build in plain language. What the AI reads every time is `AGENTS.md` (short rules; `CLAUDE.md` is a single line that pulls it in), the detailed rules are in `docs/rules.md`, and the AI reads the sections for the part it touches and gets to work.

After the AI makes changes, you can verify them with `pnpm check` and `pnpm score`. The checks that run before a commit and before a push (husky) also stop commits and pushes that contain type, lint, or formatting errors. Unit tests are not included; check how the app behaves by running it for real (end to end; see "Checking behavior (E2E)" below).

**Hand over what to build, and let an AI carry on until it is deployed**: After you create the app, run `pnpm g plan "<what to build>" [--figma <URL>]` and it writes `docs/plan.md` at the top (what to build, the URL of the design, what the app is built on, and empty sections for the AI to fill in). It works out what the app is built on (the deploy target, the database, the sign-in and so on) from the app's files, and writes "unknown" for what it cannot tell. If `docs/plan.md` already exists, it stops without writing anything (to replace it, delete the file and run it again). Ask an AI to read `docs/plan.md` and `docs/playbook.md` and follow them: it writes the plan, copies what `pnpm deploy:ready` marks "Left" into "What a person has to do" in `docs/plan.md`, builds, checks, deploys and reports. What only a person can do (an account for the deploy target, tokens, a domain and the like) is for a person to do.

## What it does

- You can create an account and sign in with an email address and a password (the Google and GitHub buttons appear only when you add their settings; see "Set up sign-in" below)
- A signed-in user can add and delete their own notes (this is a sample; build on it from here. See "Adding features" below)
- The web app uses shared components to handle all of these the same way: no double submit on a double press, a waiting indicator while sending, errors next to the fields (all fields at once), success notices, confirmation before deleting, confirmation before discarding unsaved input, loading skeletons, and empty states (see "Shared UI components" below)
- The web app's text is in Japanese and English and follows the browser's language
- Failure messages do not mention HTTP statuses or server logs (they are written for the people who use the app). For clues, look at the Network tab of the browser's developer tools and at the server log in the `pnpm dev` output
- The mobile app (Expo) offers the same sign-in and notes

## About the template

From here on, this describes the template (create-hono-tanstack-start) that this app was created from: its structure, rules, how to build on it, and how to deploy. Feel free to rewrite it to fit your app.

A template for apps built with TanStack Start and Hono RPC. It comes with sign-in (better-auth) and a database (Drizzle), and a signed-in user can add and delete their own notes. When you change what the server returns, autocompletion and type checking in the web app follow along automatically.

## What's included

| Location                          | Contents                                                                          |
| --------------------------------- | --------------------------------------------------------------------------------- |
| `apps/api`                        | The server. Hono + Drizzle + better-auth. The same code on every target           |
| `apps/web`                        | The web app. TanStack Start + Tailwind CSS v4 + shadcn/ui (black and white)       |
| `apps/mobile`                     | The mobile app (Expo). The same hooks, text, and sign-in as the web app           |
| `e2e/web`                         | E2E for the web app (Playwright; `pnpm e2e:web`)                                  |
| `packages/rpc`                    | The shared entry point for calling the server: Hono RPC client and hooks          |
| `packages/i18n`                   | The web app's text (Japanese and English). A missing English key fails types      |
| `tools/ts-diagnostic-filter`      | Hides the spurious TS2589 of Hono RPC's deep types, in the editor only            |
| `tools/ensure-env.mjs`            | Creates the local secrets file (not in git) before `pnpm dev` if missing          |
| `.vscode/`                        | Format and ESLint on save, and a type-check watch when the folder opens           |
| `AGENTS.md` / `docs/rules.md`     | Short rules the AI reads every time, and rules per part (`CLAUDE.md` is one line) |
| `@hono/cli`                       | The `hono` command (Cloudflare only; "Check without starting the server")         |
| ESLint / Prettier / husky / turbo | Local checks (below)                                                              |
| `.github/workflows/ci.yml`        | Runs only when changes reach `main` (to save the free GitHub Actions quota)       |

Dependencies are registered in `apps/api/src/container.ts` (InferDI), and the web app follows the device's light / dark setting.

Details of the mobile app are in `apps/mobile/README.md`.

**Checks before commit and push** (husky): before a commit, they stop type errors, ESLint and Prettier errors in the staged files (including comments and the boundary between the server and the web app), API keys or secret values in the diff, and a changed schema (`apps/api/src/db/schema/`) whose migration was not created and added. Before a push, they run `pnpm check` (the same as CI), and also `pnpm check:routes` only when you touched the web app, `packages`, or `pnpm-lock.yaml` (when there is no branch to compare with, `origin/HEAD` or `origin/main`, such as on the first push, they run everything).

## Set up sign-in

Sign-in uses [better-auth](https://www.better-auth.com/) (`apps/api/src/auth.ts`). With no setup, you can create an account with an email address and a password and sign in. Google and GitHub appear as buttons on the sign-in screen only if their settings are added to the server (the web app decides which buttons to show from `/api/sign-in-options`).

**Email address and password**: Create an account as described in "Run locally" above (from then on, enter your email address and password and press "Sign in"). The password length is set by `PASSWORD_MIN` (8 characters) and `PASSWORD_MAX` (128 characters) in `apps/api/src/limits.ts`, and the server and the input field use the same values.

- Email address ownership verification (a confirmation email) and password reset are not included, because they need a service that sends email. To add them, use better-auth's `emailVerification` and the `sendResetPassword` option of `emailAndPassword`
- Anyone who has an email address can sign up. The same email address cannot be used to create an account twice
- The sign-in cookie is named `<project name>.session_token` (`advanced.cookiePrefix` in `auth.ts`). Cookies for `localhost` are shared even when the port differs, so this keeps it from colliding with another app on the same PC
- The only protection against brute-force attacks is a rate limit on sign-in attempts (better-auth's: for each user IP address, sign-in and account creation are limited to 3 attempts per 10 seconds; `/get-session` is not counted) and the computational cost of hashing passwords. The counts are kept in the `rate_limit` table in the database (`apps/api/src/db/schema/auth.ts`; it stores users' IP addresses, and better-auth deletes old rows), so every machine sees the same count even when the deploy target spreads requests across many machines (counted in memory, each machine would count on its own and the limit would not hold)
- The rate limit always applies on a deployed server (one whose `BETTER_AUTH_URL` is not `localhost`) and never applies locally if the entry file passes the name of the header that carries the IP (`CLIENT_IP_HEADER`) (`rateLimit` in `auth.ts`). If it does not, the limit follows better-auth's default: it applies only when `NODE_ENV` is `production`, and the IP is read from `X-Forwarded-For` (trusted only when it has a single value, so behind several proxies everyone shares a single count). How each deploy target behaves is described in its deploy target section
- The mobile app (Expo) uses the same sign-in (`apps/mobile/README.md`)

**Sign in with Google**:

1. In Google Cloud, go to "APIs & Services" → "Credentials" and create an OAuth client ID (application type: Web application). The authorized redirect URI is `<server URL>/api/auth/callback/google` (the local URL is in "Local development" in the deploy target section)
2. Put the client ID and client secret you get into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`

**Sign in with GitHub**:

1. In GitHub, go to Settings → Developer settings → OAuth Apps and create an OAuth App. The Authorization callback URL is `<server URL>/api/auth/callback/github` (the local URL is in "Local development" in the deploy target section)
2. Put the Client ID and Client secret you get into `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`

For either provider, set the values and restart the server, and the button appears.

**Sign-in endpoints**: Of the about 30 HTTP entry points that better-auth exposes, the web app of this sample uses only sign-up, sign-in, sign-out and the sign-in check (and the round trip for signing in with Google or GitHub). The endpoints that are not used are closed by giving `CLOSED_PATHS` in `auth.ts` to better-auth's `disabledPaths`, and they answer 404. Left open, for example, `/link-social`, through which any signed-in person can add another Google or GitHub account to their user, becomes a way to stay in after a single stolen sign-in.

- The endpoints that are kept are `KEPT` in the E2E check `e2e/web/auth-surface.spec.ts`. That check confirms that every endpoint is in exactly one of `KEPT` and `CLOSED_PATHS`, and that a closed endpoint answers 404 even when signed in (when better-auth is upgraded and new endpoints appear, `pnpm e2e:web` fails)
- When you add a feature that needs an endpoint (changing the password, changing the name, deleting the account, connecting another service), move that endpoint from `CLOSED_PATHS` to `KEPT`
- The mobile app (Expo) also needs `/expo-authorization-proxy` to sign in with Google or GitHub, so that endpoint is kept as well
- Only `GET /reset-password/:token` is not closed (`disabledPaths` matches a path exactly, and a path that contains `:` cannot be closed). No password reset email is configured and no token is ever created, so whatever token is sent, it only returns to a trusted return URL with `?error=INVALID_TOKEN` (an untrusted return URL gets 403)

**When you add a feature to delete the account**: With better-auth's defaults, a signed-in person within a day of signing in can delete the account with a request that carries no password (even if the screen asks for the password, the server does not). When you open `/delete-user` with `user.deleteUser.enabled` set to `true`, also refuse a request that has no password, in `hooks.before`. An example (add it to `apps/api/src/auth.ts` and pass it as `hooks: { before: requirePasswordToDelete }` in `betterAuth({ … })`):

```ts
import { APIError, createAuthMiddleware } from 'better-auth/api'

const requirePasswordToDelete = createAuthMiddleware(async (ctx) => {
  if (ctx.path === '/delete-user' && !ctx.body?.password)
    throw new APIError('BAD_REQUEST', { code: 'INVALID_PASSWORD', message: 'Invalid password' })
})
```

**When you restrict sign-up** (only the first person, only invited people, and so on): The refusal belongs in `apps/api/src/auth.ts`. Refuse the email-and-password sign-up (`/sign-up/email`) in `hooks.before`. An example (only the first person; add it to `apps/api/src/auth.ts` and pass it as `hooks: { before: closeSignUp(env) }` in `betterAuth({ … })`):

```ts
import { APIError, createAuthMiddleware } from 'better-auth/api'

const closeSignUp = (env: Bindings) =>
  createAuthMiddleware(async (ctx) => {
    if (ctx.path !== '/sign-up/email') return
    if (await env.db.query.user.findFirst({ columns: { id: true } }))
      throw new APIError('FORBIDDEN', { message: 'Sign-up is closed' })
  })
```

- **Once even one person exists, give the same refusal for every email address.** The example refuses without looking at the email address, so the same 403 with the same body comes back whether the address is the owner's, another one, or malformed. If you restrict with `databaseHooks.user.create.before`, which refuses just before the user is created, only the owner's address gets a different refusal (a 422 with `USER_ALREADY_EXISTS…`), and anyone outside can tell whether an address belongs to the owner
- `hooks.before` takes only one function. To use it together with the account-deletion example above, tell the paths apart with `ctx.path` inside one function
- After you deploy, become the first person right away (if someone else signs up first, that person becomes the owner). When you set up Google or GitHub sign-in, the users created from those buttons do not pass through this refusal, so to restrict them too, make the same check in `databaseHooks.user.create.before`
- **The E2E tests fail as they are.** `signUp` in `e2e/web/shared.ts` assumes that every call registers a new email address, so every sign-up after the first person (such as the E2E test that `pnpm g crud` creates) is refused, and if the development database already has another account, neither sign-up nor sign-in works. Fix two things
- First: change `signUp` so that it signs up with one fixed account and, when that is refused, signs in with the same account (change the sign-up in `auth-surface.spec.ts`, and in `notes.spec.ts`, which checks the sign-in flow, the same way; when you remove the sample notes, keep `notes.spec.ts` and replace only the part about notes)
- Second: start the E2E tests' database separately from the development database, and empty it every run. How to separate it differs by deploy target and database
- [node-sqlite] The second one, for Node.js + SQLite: make `apps/api/src/dev.ts` and `apps/api/drizzle.config.ts` use the file in the environment variable `DB_FILE` when it is set, and change the API `webServer` in `e2e/web/playwright.config.ts` to `command: 'node ../../tools/reset-e2e-db.mjs && pnpm --filter @app/api dev'`, `env: { DB_FILE: 'file:../../data/e2e.db' }`, and `reuseExistingServer: false` (a running development server is not reused; if `pnpm dev` is still running, the port is taken and `pnpm e2e:web` stops). `tools/reset-e2e-db.mjs` only deletes `data/e2e.db` (and `-wal`, `-shm`, `-journal`)

Values the server reads:

| Name                                        | Meaning                                                                    |
| ------------------------------------------- | -------------------------------------------------------------------------- |
| `BETTER_AUTH_SECRET`                        | The secret that protects sign-in data. A random string of 32+ characters   |
| `BETTER_AUTH_URL`                           | The server's URL. If it is not set, local `localhost` (`API_PORT`)         |
| `WEB_ORIGIN`                                | The web app's URL. Set it when the web app and the server are apart        |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Values for signing in with Google                                          |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | Values for signing in with GitHub                                          |
| `CLIENT_IP_HEADER`                          | The name of the header that carries the user's IP (used by the rate limit) |

`BETTER_AUTH_SECRET` is required. Command to generate a secret: `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`

## Adding features

The files to touch when you replace the sample notes with your own feature are listed under "Files to touch when replacing the sample (notes) with your own feature" below.

**Add list, add, edit and delete in one go**: `pnpm g crud <name> <field>:<type> …` creates the table (Drizzle), migration, model, resource, route, hooks, screen, and E2E test in the same shape as the sample notes (for example, `pnpm g crud post title:string body:text done:boolean count:integer`; the screen is `/posts`). `pnpm g` alone shows how to use it. The generator itself is not in this app; it is in the `create-hono-tanstack-start` package. Only two lines of `package.json` come with the app: the `g` script (with the language the app was created in, as in `create-hono-tanstack-start g --lang en`), and `create-hono-tanstack-start` in `devDependencies` (the version it was created with, written exactly, without `^`). The messages of the tool (the list of files it wrote, what to do next, why it stopped) come out in the language in `g`; a `--lang` you add later wins, as in `pnpm g crud … --lang ja`. Only the title of the generated E2E test is the exception: it goes into the app's code, so it always comes out in the language in `g` (the language the app was created in), whatever `--lang` you add. A newer version of the generator may change the shape of the code it creates (what it already created does not change).

- The name is singular, in English, camelCase starting with a lowercase letter (`post`, `blogPost`). The plural is made by a simple rule (`s`, `ies`, `es`); when it does not fit, pass it with `--plural <plural>`. The table name is the snake_case plural, and the URL is the kebab-case plural (`/api/blog-posts`, `/blog-posts`)
- There are five types: `string` (one line of text, up to 200 characters), `text` (long text, up to 5000 characters), `integer` (a whole number; the range it creates is the whole 32-bit range, -2147483648 to 2147483647. To narrow it, edit `<NAME>_<FIELD>_MIN` and `_MAX` in `apps/api/src/limits.ts` [for example `POST_COUNT_MIN`], and add a range check to the screen's check, `problemsOf…` in `apps/web/src/components/<name>-fields.tsx`), `date` (a date, a string written like `2026-01-31`; the input is `type="date"` and starts empty; the list shows the value as it is), and `boolean` (yes or no; no at first). Fix the generated code for other types
- A `?` after the type makes a field optional (`'body:text?'`; put it in quotes, because the shell reads `?` itself). It cannot be used on `boolean` (it starts as "no", so it is never empty). For an optional field, the database allows null, an empty string becomes null (the server turns it into null for `string` and `text`, the screen for `integer` and `date`), the screen does not check for an empty field, and the list shows nothing for it when it is empty (the generated E2E test adds a row with it empty, fills it in by editing, and empties it again). A field without `?` is required, and at least one required field is needed
- At the end, to rebuild the list of routes of the web app (`apps/web/src/routeTree.gen.ts`), it runs the web app's build (`pnpm routes`), which takes a while. When the build succeeds, its output is not printed; only when it fails is the output printed as it is. The list of files it wrote and what to do next come at the very end of the output
- `--no-migrate` does not create the migration. Use it when you edit the generated table first and run `pnpm db:generate` yourself (if the tool creates it first, you end up with two migrations after your edit). The message at the end says so too
- Every row belongs to the person who created it. Listing, editing, and deleting touch only your own rows, and someone else's rows return 404 without revealing that they exist (the same as the sample)
- Everything it writes, and every place it adds to, is checked first. When a file with the same name exists, a place to add to cannot be found (after you change the sample a lot, for example), or the name or a type cannot be used, it writes nothing and stops, telling you why and what to add by hand. If the cause is a file with the same name (often an empty page you made earlier, `apps/web/src/routes/_app/<plural>.tsx`), delete that file to replace it, then run the tool again (there is no option to overwrite)
- What it does not create: a link in the header navigation. The text is a placeholder that reuses the name and the field names as they are, so fix `packages/i18n/src/locales/ja/<plural>.ts` and `en/<plural>.ts`
- The screen is created at `/<plural>` (`/posts` for `post`), not at the home page (`/`). To make an app with just one page, replace the contents of `apps/web/src/routes/_app/index.tsx` (the sample's home page) with the contents of that page (keep `createFileRoute('/_app/')` and `data-testid="home-page"`; the sign-in check looks for it), delete `<plural>.tsx`, run `pnpm routes`, and change `page.goto('/<plural>')` in the generated E2E test to `'/'`
- It does not create a screen for the mobile app (`apps/mobile`)
- The screens it creates use the same shared parts as the sample notes (`useDraft`, `DraftForm`, and `DeleteConfirm`, in "Shared UI components" below), so however many times you use it, hardly any duplicated code grows and the "no duplicated code" score of `pnpm score` hardly goes down (when the last fields of two tables have the same type, a few lines of the table definitions can overlap)
- It works only in apps that have their own sign-in (in an app created with `--platform`, `apps/api/src/auth.ts` is missing, so it says so and stops). It tells which database the app uses from `apps/api/src/db/schema/columns.ts`. Run it in the top folder of the app

**Add an API**

1. Write the database reads and writes in `apps/api/src/models/<name>.ts` (`<name>Model(db)` returns an object of functions), the shape that the API exposes in `resources/<name>.ts`, and the Hono route in `routes/<name>.ts` (the samples are the notes' `note.ts` / `notes.ts`; routes that require sign-in go through `requireUser`, and the model is received with `c.var.di.get('<name>')`)
2. Register the model with one line in `apps/api/src/container.ts` (see "Add a dependency" below)
3. Add one line to the `.route()` calls in `apps/api/src/index.ts`
4. Write the TanStack Query hooks in `packages/rpc/src/features/<name>/` and export them from `packages/rpc/src/index.ts`
5. The web app calls those hooks from `@app/rpc` (the response types are inferred from the server, so do not write them by hand)
6. Add an E2E that goes through the new behavior to `e2e/web/` (the sample is `notes.spec.ts`; for a route that requires sign-in, also add a check to `guard.spec.ts` that it returns 401 without signing in)
7. The mobile app (Expo) can call the same hooks (the sign-in cookie is attached by `configureRpc` in `apps/mobile/App.tsx`)

**Add a dependency** (a model, something that calls an external API, and so on; the mechanism is [InferDI](https://inferdi.com), with no classes or decorators)

1. Add one line to `apps/api/src/container.ts`. Example: `.registerFactory('mailer', (c) => mailer(c.get('env')), ['env'], 'scoped')` (`['env']` lists the names of what this dependency uses. `env` is `Bindings`, and `db` is `env.db`. A misspelled name fails the type check)
2. In the route, write `c.var.di.get('mailer')` (the type comes from the registration, so you do not write it by hand. The route's type is `UserEnv` (`user.ts`) if it requires sign-in, otherwise `DiEnv` (`container.ts`))

Dependencies are rebuilt for every request (`'scoped'`), so the same code works on deploy targets where the database and settings are passed in per request. The glue that opens and closes a scope is the short middleware in `apps/api/src/scope.ts` (InferDI's Hono integration is not used, so it is not tied to a Hono version), and if closing fails, the response is left intact and the failure is logged.

**Returning input errors**: The server puts a code from `apps/api/src/limits.ts` (`NOTE_ERRORS`) in the zod message, and `badInput` in `apps/api/src/routes/schemas.ts` returns all fields together as `{ errors: [{ field: <field name; null if it is not tied to a field>, error: <code> }] }` (the same shape for a single error; only the first error is kept for each field). The hook's `validationError` throws a `FieldErrors` (from `@app/rpc`; its `errors` is a list of `{ field, message }`) made from the codes it could turn into text, and the web app shows them next to all the fields with `useFormError` and moves focus to the first field. A 400 whose code is not known becomes the generic `rpcError` text (without the HTTP status).

**Read response headers from a web app on a different origin**: The browser cannot read response headers such as `Content-Disposition` (the file name) unless you add the header name to `exposeHeaders` in the `cors` call in `apps/api/src/index.ts`.

**Add or change a table**: Edit `apps/api/src/db/schema/` and run `pnpm db:generate`, and a migration is created in `apps/api/migrations/` (if you commit without creating it, the pre-commit check blocks the commit). You can follow the "Database" section below to see how to apply it.

**Add a sort order and a filter to a list** (to the list that `pnpm g crud` created; a filter on one field, `<field>`; the order it creates is newest first)

1. Model (`apps/api/src/models/<name>.ts`): add the field to sort by to `orderBy` in `list` (`{ <field>: 'desc', createdAt: 'desc', id: 'desc' }`; also decide the order for equal values). For a filter, add an argument to `list` and write `{ createdBy: userId, <field>: value ?? EmptyFilter }` in `where` (passing `undefined` fails at run time, so skip it with `EmptyFilter` from `drizzle-orm`)
2. Route (`apps/api/src/routes/<plural>.ts`): make it `.get('/', zValidator('query', z.object({ <field>: z.coerce.number().int().optional() }), badInput), …)` and pass `c.req.valid('query').<field>` to the model (a query value arrives as a string, so turn it into a number with `z.coerce.number()`)
3. Hook (`use<Plural>` in `packages/rpc/src/features/<plural>/`): make it `use<Plural>(value?)` and put the value into `queryKey` (`[...KEY, value ?? 'all']`). `invalidate…` passes only `KEY`, which matches by prefix, so leave it as it is and every filtered result is refreshed
4. The call: `$get({ query: value === undefined ? {} : { <field>: String(value) } })` (a `query` value is a string; passing a number fails the type check)
5. Screen: keep the filter value in `useState` and pass it to `use<Plural>(value)`. When a filter leaves 0 rows, show a different sentence from the one for "nothing yet" (the `message` of `EmptyState`)

**Add UI text**: Do not write UI text in code. Add a key to `packages/i18n/src/locales/ja/<section>.ts` and look it up with `t('section.key')`. Add the same to `en` (with `satisfies Shape<typeof ja>` in `en/index.ts`, a missing key fails the type check). When there are 9 or more sections (`<section>.ts`), the import lists in `ja/index.ts` and `en/index.ts` are counted as duplication by `pnpm score` (up to 8 are not counted), so then merge several sections into one file.

**How the language is chosen**: The server picks the language from the request's `Accept-Language` header (only `ja` and `en`; `ja` if nothing matches; `i18nOfRequest` in `packages/i18n/src/index.ts`) and uses it for `<html lang>` and the `<head>` description (`Vary: Accept-Language` is in the `headers` of `routes/__root.tsx`). The browser starts from that `<html lang>` (`apps/web/src/lib/i18n.ts`; `navigator.languages` only when it is missing). All current pages use `ssr: false`, so these two are the only things shown in the language the server chose. When you add a page whose body is rendered on the server, follow these two rules.

- Look up text rendered on the server with `useTranslation()` or with the `t` of `match.context.i18n` in `head`, not with the module-level `t` (the `t` from `@app/i18n`) (because the module-level `t` is always Japanese on the server, so the text differs when an English browser re-renders it)
- Do not switch the language of the shared i18next (`i18n` from `@app/i18n`) in the middle of a request (because the server handles several requests at the same time in one process, so another language would leak into other requests). `apps/web/src/router.tsx` creates the per-request language with `cloneInstance` and passes it in through `I18nextProvider` and the router context (`i18n`)

After you change the text used by a server-rendered page, restart `pnpm dev` (the server side may keep the old text, and a hydration warning may appear once). To check, run `pnpm dev`, send about 40 requests at the same time, alternating `curl -H 'Accept-Language: en'` and `ja`, and check that every response is entirely in its own language.

**Add a page**: After you add a file to `apps/web/src/routes/`, run `pnpm routes` and commit the regenerated `apps/web/src/routeTree.gen.ts` (a generated file) along with it (otherwise the pre-push check, `pnpm check:routes`, blocks the push). How to give a page a title and how to measure at a width of 320 are in "Shared UI components" below.

**Add a UI component**: shadcn/ui components are added to `apps/web/src/components/ui/` with `yes n | pnpm --filter @app/web exec shadcn add <name>` (`yes n |` answers "no" to the question whether to overwrite components that already exist, such as `button` that `dialog` uses, so only the component you want is added). A new component adds npm's `cn` (by shadcn) and reads it with `import { cn } from "cn"`, so if `git diff apps/web/package.json` shows that `cn` was added, remove it with `pnpm --filter @app/web remove cn` and change the added component's import to the `cn` in `@/lib/utils` (do not keep two `cn`s; this import is the only thing you edit by hand in `components/ui/`).

## Files to touch when replacing the sample (notes) with your own feature

The sample notes are scattered across the files below. Keep sign-in, `apps/api/src/scope.ts`, `apps/api/src/routes/health.ts`, `e2e/web/auth-surface.spec.ts`, and `e2e/web/shared.ts`; they are not part of the sample. Keep the shared parts of an add, edit, and delete screen too (`apps/web/src/lib/draft.ts`, `apps/web/src/components/draft-form.tsx`, and `apps/web/src/components/delete-confirm.tsx`); the notes screen only uses them.

- Table: `apps/api/src/db/schema/notes.ts` and `notes` in `apps/api/src/db/relations.ts` (run `pnpm db:generate` after changing them. If you have not deployed yet, you may delete `apps/api/migrations/` and recreate it with `pnpm db:generate`. Reset the local database too [how to do it is where the bullet in "Run locally" above that begins "How the database runs locally" points; if an old migration is still applied, the new migration fails]. After you have deployed, do not delete old migrations; add new ones). If you remove the sample together with `pnpm g crud`, pass `--no-migrate` to `pnpm g crud` (if you do not, creating the migration first leaves two more migrations once the sample is removed), and run `pnpm db:generate` once, after the removal
- Server: `apps/api/src/models/note.ts`, `apps/api/src/resources/note.ts`, `apps/api/src/routes/notes.ts`, `notes` in `apps/api/src/container.ts`, `.route('/api/notes', …)` in `apps/api/src/index.ts`, and `NOTE_BODY_MAX` and `NOTE_ERRORS` in `apps/api/src/limits.ts`
- Hooks: `packages/rpc/src/features/notes/` and the export in `packages/rpc/src/index.ts`
- Web app: `apps/web/src/components/notes.tsx` and `apps/web/src/routes/_app/index.tsx` (where `<Notes />` is placed, and the title in `head`), `e2e/web/notes.spec.ts` (the only check that goes through the sign-in screen: create an account, sign out, sign in again. Replace only the part that adds and deletes a note with your own feature, and keep the sign-in flow), and `e2e/web/guard.spec.ts` (it checks that `/api/notes` returns 401, and that fails once the sample is removed, so change it to a route of your own API, or delete it. If you add your first API with `pnpm g crud`, the tool adds a check for the route it created, so delete the sample's check after that)
- Mobile: `apps/mobile/components/notes.tsx`, `<Notes />` in `apps/mobile/App.tsx`, and `apps/mobile/.maestro/notes.yaml` (the mobile screen has the same shape as the sample notes, so it breaks when you remove the sample: replace it with your own feature. `pnpm g crud` does not create a mobile screen. If you do not use the mobile app, pass `--no-expo` when you create the app; there is no procedure for removing it afterwards. `apps/mobile/README.md` also mentions notes)
- UI text: `packages/i18n/src/locales/ja/notes.ts` and `packages/i18n/src/locales/en/notes.ts` (and `notes` in each `index.ts`), and `noteNotFound` and the notes entries of `actions` in `packages/i18n/src/locales/ja/rpc.ts` and `packages/i18n/src/locales/en/rpc.ts`, and `description` in `packages/i18n/src/locales/ja/home.ts` and `packages/i18n/src/locales/en/home.ts` (the description of the app that appears in search results and when the page is shared)
- Documents: "What's included", "What it does", and "Adding features" in this README, and the mentions of notes in `docs/rules.md`, `docs/playbook.md` and `AGENTS.md` (rewrite the lines of `AGENTS.md` that assume the sample notes once the sample is removed). After removing it, search for `note` across this README, `docs/rules.md`, `docs/playbook.md` and `AGENTS.md` (`grep -n`) and fix whatever is left. Delete the opening paragraph of this section and the list from "Table" to "Documents" (and the AWS paragraph), because they change meaning once the sample is gone; keep "The shapes `pnpm g crud` relies on" below, because `pnpm g crud` keeps relying on them

[aws] On AWS, the sample job (creating a note puts a copy in S3) is also a sample, and it is not in this list. How to remove it is in "Removing the samples" in the "Deploy to AWS" section below (to replace it, also read "When you add a job" in the same section, right after it). Once it is removed, delete that section's lists too, because they change meaning once the sample is gone.

**The shapes `pnpm g crud` relies on**: the tool finds the places below by their shape and adds to them (it checks every place to add to before it writes anything, and if one cannot be found it writes nothing and stops). Keep these shapes when you remove the sample notes too.

- Server: the `import * as … from './schema/…'` lines in `apps/api/src/db/relations.ts`, the group of tables passed to `defineRelations(` (`authSchema`, or `{ ...authSchema, ...<table> }`; the tool rewrites `defineRelations(authSchema, …)` to `{ ...authSchema, … }` and then adds to it), and the `(r) => ({` that follows. The `.route('/api/…', …)` chain in `apps/api/src/index.ts` (it adds after the last one). The `.registerFactory(…)` chain in `apps/api/src/container.ts`, from `const root = new Container()` to the first blank line. `export const WEB_PORT` in `apps/api/src/limits.ts` (it adds just before it)
- E2E tests: the `})` at the end of `e2e/web/guard.spec.ts` (it adds one line before it, the check that the route returns 401 without signing in; keep the `request` that line uses, and `API` from `./shared`). `signUp(page)` in `e2e/web/shared.ts` (the generated E2E test creates the account with it)
- Callers: the `export { … } from './features/…'` lines in `packages/rpc/src/index.ts`, and the `index.ts` and `rpc.ts` of the UI text, also rely on the same shape as the sample notes

## Checking behavior (E2E)

Unit tests are not included. Check how the app behaves by running it for real (end to end).

**The web app (Playwright)**: `pnpm e2e:web` uses the server (`pnpm --filter @app/api dev`) and the web app (`pnpm --filter @app/web dev`) if they are already running, starts them if not, and goes through the flows in `e2e/web/` with Chromium. There are three samples. `notes.spec.ts` creates an account → signs in again → adds a note → deletes it. `guard.spec.ts` checks that a person who is not signed in cannot open a protected page or the API (when you add a route that requires sign-in, add a check here that it returns 401 without signing in). `auth-surface.spec.ts` is the check described in "Sign-in endpoints" above.

- The accounts used for a check are created with random email addresses. The template has no way to delete an account, so they stay in the local database (the notes are deleted during the check)
- The ports are `WEB_PORT` and `API_PORT` in `apps/api/src/limits.ts`. If another app is running on the same port, the check connects to that app, so change the ports or stop that app before you run it
- If the browser binary (Chromium) is missing, install it with `node_modules/.bin/playwright install chromium` (install it again when you upgrade `@playwright/test` in `e2e/web/package.json`)
- E2Es take time, so they do not run in the check before a push (husky) or in CI. Run them by hand when you add or change behavior

**The mobile app (Expo)**: It goes through the flows with Maestro (`pnpm e2e:mobile`). What to prepare and how to run it are in "Checking behavior (Maestro)" in `apps/mobile/README.md`.

**IDs of components**: An E2E finds components by ID, never by text (text breaks when the language or the wording changes). Put `data-testid` on pressable and input components (`<screen>-<component>`; on the sign-in screen, `login-email`. `FormField` gives a field's `id` the same value as the field's `data-testid`). If you forget one, `pnpm lint` (the ESLint rule `local/test-ids`) stops it. The components it checks are listed in `TEST_ID_PARTS` in `eslint.config.mjs`, and it does not check `components/ui/`, `routeTree.gen.ts`, elements that pass their attributes with `{...props}`, or elements with `asChild`.

The components of the mobile app (`apps/mobile`) get a `testID` with the same value as the matching component of the web app (`login-email` is the same on both).

## Shared UI components

The web app uses shared components in `apps/web/src` to keep its handling of double presses, waiting, errors, and notices consistent. When you add a screen, use the components below instead of rewriting them for each screen. The sample is `components/notes.tsx`.

The sample sign-in screen is `components/login-form.tsx`.

- **`useOnce`** (`lib/once.ts`): wrap a write submission in `once((done) => mutate(input, { onSettled: done }))` (because TanStack Query's `isPending` does not become true until the next render, so it cannot stop a quick second press or repeated Enter; `ConfirmBox` uses it internally)
- **`SubmitButton`** (`components/submit-button.tsx`): while sending, it shows a spinner and a pending label such as "Adding…" (`pendingLabel`), and it uses `aria-disabled`, not `disabled`, so focus is not lost. On server-rendered pages (pages without `ssr: false`), it cannot be pressed until the page has hydrated, so that a press cannot trigger the browser's ordinary submission (`useHydrated` in `lib/hydrated.ts`)
- **`FormField`, `useFormError`** (`components/form-field.tsx`, `lib/form-error.ts`): the submit button can be pressed even when a required field is empty; pressing it shows the reason next to the field, sets `aria-invalid`, and moves focus there (`errors.fail(field, message)`; with two or more empty fields, `errors.failAll([{ field, message }, …])`; an error not tied to a field is `errors.formError`; call `errors.clear()` when the input changes). For a long-text field, place `components/ui/textarea.tsx` inside a `FormField`
- **`PasswordInput`** (`components/password-input.tsx`): the password field (show / hide). State the length rule in advance, below the field, with the `hint` of `FormField`
- **`notify`** (`lib/notify.ts`): show success notices with `notify.success`, and do not call `toast` directly. There is one `<AppToaster />` in `routes/__root.tsx`, at the top below 640px width and at the bottom right on wider screens. `components/ui/sonner.tsx` uses `useTheme` from `next-themes`, but there is no `ThemeProvider`, so it follows the device's light / dark setting
- **`INLINE_ERROR`** (`packages/rpc/src/query.tsx`): the `MutationCache` always shows a failed write through the notice that `apps/web/src/router.tsx` registers (`notify.error`) (if none is registered, it logs to the console and never silently discards it). Only write hooks that already show the reason inside the screen (next to a field, in `ErrorText`, or in `ConfirmBox`) get `meta: INLINE_ERROR`, so the failure is not shown twice (the samples `useAddNote` and `useDeleteNote`)
- **`ConfirmBox`, `useDisclosure`** (`components/confirm-box.tsx`, `lib/disclosure.ts`): confirmation before deleting (focus goes to "Cancel" when it opens, Escape closes it, and focus returns to the pressed button when it closes). The button's `ref` is returned separately from the state (returning them together makes `react-hooks/refs` fail). Focus cannot stay on a deleted row, so move it to the heading (`tabIndex={-1}`)
- **`useDiscardGuard`, `DiscardConfirm`** (`lib/discard.ts`, `components/discard-confirm.tsx`): while something has been typed (`useMarkDirty`), it asks before the input is discarded by Cancel, Escape, moving to another page, going back, or reloading, and when it closes, focus returns to the field that had it (`useFieldFocus`). The test IDs are the same as `ConfirmBox`'s: `<testId>-confirm`, `-yes`, `-no`
- **`useDraft`, `DraftForm`, `DeleteConfirm`** (`lib/draft.ts`, `components/draft-form.tsx`, `components/delete-confirm.tsx`): the common parts of an add, edit, and delete screen. `useDraft` holds the field values, the input mistakes, and the submission (which goes through `useOnce`), and connects to a field with `form.field('name')`, `form.text('name')`, and `form.check('name')`. `DraftForm` is the frame, error, buttons, and Ctrl (Command) + Enter of an add form (while something has been typed, Cancel, Escape, and moving to another page ask before discarding it) and of an edit form (pass `onClose`; focus goes to the first field when it opens). `DeleteConfirm` is `ConfirmBox` with the words for deleting. The sample notes and the screens made by `pnpm g crud` use the same parts (a frame is not rewritten for every screen). The test IDs come from the `testId` you pass to `DraftForm`: `<testId>-form`, `-form-error`, `-add` (`-save` for an edit form), `-cancel`, and `-discard`
- **`EmptyState`** (`components/empty-state.tsx`): a one-line description when there are no items, with no frame, round icon, or button such as "Write a note". Pass a button as a child only when the next action is not in view
- **`RowsPlaceholder`** (`components/skeleton.tsx`): a loading skeleton. Make it the same height as a real row, and when you change how a row is built, change the skeleton to match
- **`AppBrand`, `APP_MARK_HREF`** (`components/app-brand.tsx`, `lib/app-mark.ts`): the mark in the header and on the tab (an SVG of the first letter of the app name on a square of `MARK_COLOR`). To use your own mark, change only `lib/app-mark.ts`. When you put `AppBrand` in a flex row, pass `className="min-w-0"` (when there is not enough width, the app name is cut with "…" instead of wrapping)
- **`ErrorText`, `LoadError`, `Loading`** (`components/error-text.tsx`, `load-error.tsx`, `center-screen.tsx`): showing a failure (`role="alert"`), a failed fetch (with retry), and waiting
- **`pressed`** (`lib/keys.ts`): check Enter and Escape with `pressed(event, 'Enter' | 'Escape')`, not by comparing `event.key` directly (it returns false for the Enter that confirms a Japanese IME conversion and for Safari's keyCode 229)
- **`titleMeta`, `useDocumentTitle`** (`lib/app-title.ts`, `lib/document-title.ts`): the title of each screen (`<screen name> | <app name>`). Use `titleMeta(match.context.i18n.t('…'))` in the route's `head`, and `useDocumentTitle` for titles that need data and for 404. When you add a screen, give it a title too
- **`PAGE_WIDTH`** (`lib/layout.ts`): lines up the header content (`components/app-header.tsx`) and the body (the `<main>` in `routes/_app.tsx`) with the same width (centered, 768px) and padding (`px-4`). To change the width, edit only this

When you place a field on a server-rendered page (the sample sign-in and notes screens use `ssr: false`), make it keep text typed before hydration: do not let React hold the value; give the field a `name` and read it from `FormData` on submit (if React holds the value, the typed text reverts to empty on the first re-render after hydration). For a multi-line field that has an initial value (`<textarea defaultValue="…">`), React 19 overwrites the typed text with the initial value at hydration, so start it empty and, after hydration, put in the initial value if it is still empty.

Both reads and writes use `networkMode: 'always'` (`packages/rpc/src/query.tsx`) because with TanStack Query's default (`'online'`), they wait while offline without showing a reason, and the queued writes are sent silently when the connection returns (with `'always'`, they fail immediately and the reason is shown). To check, use Playwright's `context.setOffline(true)` (not `route.abort`) and confirm that adding and deleting show a reason right away, and that nothing is sent after you switch back with `setOffline(false)`.

In the mobile app (`apps/mobile`), `App.tsx` shows the same failure notice with `Alert`.

`styles/globals.css` makes touch targets (`[data-slot='button']` and `[data-slot='input']`) at least 40px tall below 640px width, adds a pointer cursor to clickable components, makes the focus ring of links the same as the buttons', and sets the text of small buttons (`size="sm"`) and notices to 14px (`animate-enter` and `tap-target` are here too). So that Japanese text is not broken in the middle of a word, `<body>` (`routes/__root.tsx`) has `[word-break:auto-phrase]`. Links inside a sentence use `TEXT_LINK` (`lib/text-link.ts`), and entrance motion is `animate-enter` (it does not animate when the reduced-motion setting is on).

**When adding or changing a screen (320 px wide)**: At a width of 320 px, on every screen (including the states that show an error or a confirmation box), measure that `document.documentElement.scrollWidth - window.innerWidth` is 0 or less and that the number of elements whose right edge exceeds `clientWidth` is 0 (excluding the screen-reader-only `sr-only` elements and fixed-position elements). Even when horizontal scroll is 0, some elements may still overflow beyond the screen. A button that holds long text should not have a fixed height (`h-auto min-h-11`) and should be able to wrap its text (`whitespace-normal`). Set `grid` columns with `grid-cols-1` (otherwise the columns grow to fit their contents and cards spill off the screen). When you add a pressable component to the header, show only the icon below 640 px width (`max-sm:size-10 max-sm:px-0`; hide the text with `max-sm:sr-only`).

## Push to GitHub

After `pnpm install`, make the first commit and turn this folder into a GitHub repository. Commit the `pnpm-lock.yaml` that `pnpm install` creates as well. GitHub CI and the deploy target's build both install dependencies from this lockfile. `gh repo create` adds a repository to the owner's GitHub account, so when an AI runs it, it first asks the owner whether the repository name and a private repository (`--private`) are fine.

```bash
git add -A && git commit -m "First commit"
gh repo create my-app --private --source . --push
```

`gh` is the GitHub CLI. It assumes you have installed it beforehand and signed in with `gh auth login`.

If you created an empty repository on GitHub first and created this app in the folder you cloned with `git clone` (so `origin` is already set), push with `git push -u origin main` instead of `gh repo create` (the first branch is named `main`).

After you push, run `pnpm deploy:ready` to see which of the steps a person has to do before deploying (such as registering the secrets of the deploy target) are done and which are left. It uses `gh` to look only at the names that are registered, and does not read the values. For each step that is left, it says what to do and where, and when an AI may do it for you, it prints the command in one line (for the GitHub repository, once the owner says yes). At the end of the output, it says that the list covers the route that deploys from GitHub Actions, and names the section about deploying from your computer.
