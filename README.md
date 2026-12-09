# create-hono-tanstack-start

English | [日本語](https://github.com/OotaShikou/create-hono-tanstack-start/blob/main/README.ja.md)

Creates a scaffold for apps that connect TanStack Start (the web app) and Hono (the API) through Hono RPC types. It comes with sign-in (better-auth) and a database (Drizzle), and you pick one deploy target: Cloudflare, AWS or a Node.js server.

**English or Japanese.** When you create an app you choose the language: the command asks first (or use `--lang en` or `--lang ja`), and the prompts, the docs of the new app (`README.md`, `CLAUDE.md`, `AGENTS.md`) and the text inside its code (tool output, git hook messages, workflow names, error messages) follow your choice.

```bash
npm create hono-tanstack-start@latest
```

You need Node.js 26 or later (26.12 or later for an app you deploy to Cloudflare) and pnpm. This command does not send any usage data anywhere.

## What's included

- **The web app and the API are connected by types**: `apps/web` (TanStack Start + Tailwind CSS v4 + shadcn/ui + TanStack Query) and `apps/api` (Hono + Drizzle) are joined by `packages/rpc` (typed hooks for Hono RPC)
- **Dependencies are registered in one place**: `apps/api/src/container.ts` registers the parts (the notes model, sign-in, and so on), and a route gets one with `c.var.di.get('notes')` ([InferDI](https://inferdi.com): the types come from the registration, with no classes or decorators)
- **Sign-in and a working sample**: better-auth (email and password; Google and GitHub only when you set them up). A small sample lets a signed-in user add and delete their own notes
- **Pick one deploy target**: Cloudflare (Workers), AWS (CloudFront + Lambda + RDS) or a Node.js server (Docker). Only the files, dependencies and commands for the chosen deploy target are included, and the AWS and Node.js server apps contain nothing from Cloudflare. Deploying to Cloudflare is one command: `pnpm deploy:cf`
- **Pick a database**: PostgreSQL or SQLite (D1 on Cloudflare). The local PostgreSQL needs no install (PGlite)
- **Ready to hand to an AI**: `CLAUDE.md` and `AGENTS.md` with the rules of the code, checks before every commit and push (husky: types, ESLint and Prettier), and `pnpm score`, which measures a rough score for the code. Unit tests are not included; the app is meant to be checked by running it for real (end to end)
- **Also included**: Japanese and English text for the screens (`packages/i18n`), a mobile app (Expo; leave it out with `--no-expo`), and GitHub Actions (CI, and deploying to Cloudflare)

You can also create an app that does not keep its own sign-in and asks a "platform" with shared sign-in and billing instead (`--platform <name>`; only with Cloudflare + SQLite).

## Usage

```bash
npm create hono-tanstack-start@latest my-app
npm create hono-tanstack-start@latest .
npm create hono-tanstack-start@latest my-app -- --deploy aws --docker-db --no-expo
npm create hono-tanstack-start@latest my-app -- --deploy node --db sqlite --no-expo
npm create hono-tanstack-start@latest my-app -- --lang en --platform acme
pnpm create hono-tanstack-start my-app --deploy aws
```

Run in a terminal with no flags (just `npm create hono-tanstack-start@latest`), it asks about whatever the flags did not decide, in this order:

1. Language: English or Japanese (asked first)
2. The folder name
3. Where do you want to deploy?: Cloudflare (default), AWS or a Node.js server. Pick one
4. Which database?: the choices depend on the deploy target. Cloudflare: PostgreSQL (default; connects to Neon or similar through Hyperdrive) or SQLite (D1). Node.js server: PostgreSQL (default) or SQLite (libSQL: a file, Turso, etc.). AWS supports only PostgreSQL on RDS, so it does not ask and prints one line: "The database is PostgreSQL on RDS"
5. How do you want to run PostgreSQL locally? (PostgreSQL only): PGlite (default; needs no install) or Docker
6. Include Expo (the mobile app)?

Before creating anything it shows your choices on one line (example: "Deploy target: AWS / Database: PostgreSQL (locally: Docker) / Mobile app: no"). If you press Ctrl+C or Esc while choosing, nothing is created: it says "Cancelled" and exits with code 1. With `--yes`, or when no terminal is attached (CI, or when an AI runs it), it does not ask and creates the app with the defaults (Cloudflare, PostgreSQL, PGlite, with Expo; the folder is `my-app` if you give none), in your system language unless you pass `--lang`. With `--platform` it does not ask for the deploy target, the database or Expo (they are fixed to Cloudflare, SQLite and no mobile app); it asks only for the folder name (the platform is chosen only by the flag). The prompts are [@clack/prompts](https://github.com/bombshell-dev/clack).

| Option                           | Meaning                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| folder                           | Where to create the app. `.` means the current folder                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `--lang ja\|en`                  | The language of the prompts, the messages, the docs of the new app and the text inside its code. Without it, an interactive run asks first; with `--yes`, or without a terminal, your system language decides (`LC_ALL`, `LC_MESSAGES`, `LANG`, then the system default: `ja` if it starts with ja, otherwise `en`). An unknown value stops and lists the allowed values                                                                                                                                                                  |
| `--deploy cloudflare\|aws\|node` | Where to deploy: `cloudflare` (default), `aws` (CloudFront + Lambda + RDS; AWS CDK) or `node` (a Node.js server; includes a Dockerfile). You can pick only one. An unknown value stops and lists the allowed values                                                                                                                                                                                                                                                                                                                       |
| `--db postgres`                  | Use PostgreSQL (default). Locally it is PGlite (a PostgreSQL that needs no install) or Docker, and on Cloudflare it goes through Hyperdrive. The connection string decides where it connects, so Neon, Supabase, RDS or a PostgreSQL you run yourself all work                                                                                                                                                                                                                                                                            |
| `--db sqlite`                    | Use SQLite: D1 on Cloudflare, libSQL on a Node.js server (a file, or a remote libSQL such as Turso). Cannot be used with `--deploy aws` (AWS supports only PostgreSQL)                                                                                                                                                                                                                                                                                                                                                                    |
| `--docker-db`                    | Run the local PostgreSQL in Docker (default: PGlite). `postgres:19` from `compose.dev.yaml` starts together with `pnpm dev`. Only with `--db postgres`                                                                                                                                                                                                                                                                                                                                                                                    |
| `--no-expo`                      | Leave out the mobile app (Expo)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `--expo`                         | Include the mobile app (Expo) (default)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `--platform <name>`              | Create an app that does not keep its own sign-in and asks the platform instead. `<name>` is the prefix of the platform Worker names (`<name>-api`, `<name>-web`: lowercase letters, digits and hyphens, starting with a lowercase letter; hyphens cannot be doubled or last; up to 40 characters). Works only with `--deploy cloudflare`, `--db sqlite` and no mobile app (combined with `--deploy aws`, `--db postgres`, `--docker-db` or `--expo`, it stops and says which one is not allowed). Just adding it selects that combination |
| `--no-install`                   | Do not run `pnpm install` after creating the app (by default it does)                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `--yes`, `-y`                    | Create the app with the defaults, without asking (and do not start it afterwards)                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `--help`, `-h`                   | Show the usage                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

The target folder must not exist yet, or must be empty (a folder holding only `.git` and `.DS_Store` counts as empty; anything else stops it before it writes a file). It never creates the app in your home folder, Desktop, Documents or Downloads (`~`, `~/Desktop`, `~/Documents`, `~/Downloads`) or at the top of a disk, even when they look empty (so a stray `.` cannot put your Desktop under git). Give only one folder. An unknown option stops with an error that includes the usage (the old `--aws` and `--node` are now `--deploy aws` and `--deploy node`). After creating the files it also runs `git init` if the folder is not under git yet (when you create the app in a subfolder of another repository, it skips `git init` and says so in its notes). A name that starts with a digit gets the prefix `app-` (an AWS stack name must start with a letter).

After creating the app, it runs `pnpm install` in the new folder (the output is shown as is; the husky hook is installed by `pnpm install`, so `git init` runs first). In an interactive run it finally asks "Start the app locally now?" and, if you say yes, runs `pnpm dev` (stop it with Ctrl+C). With `--yes`, or when no terminal is attached (CI, or when an AI runs it), it does not ask and does not start the app. With `--no-install` it skips installing, and the notes show `pnpm install`. If `pnpm` is not found, it does not stop: it shows how to install it with `npm install -g pnpm`. If `pnpm install` fails, it keeps the created files, shows how to retry, and exits with code 1.

The closing notes, the place to open locally, the secret files and the deploy command depend on the deploy target.

| Deploy target | Locally (`pnpm dev`)                                                                         | Secret files (none are committed to git; permissions 600)                                                                                                                                    | Deploy                                                                                                                                                                   |
| ------------- | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `cloudflare`  | The web app at http://localhost:3000, the server at http://localhost:8787/api/hello          | `apps/api/.dev.vars` (local) and `apps/api/.env.deploy` (deploy; with PostgreSQL it also holds an empty `DATABASE_URL=` line)                                                                | One command, `pnpm deploy:cf` (with PostgreSQL, first set `DATABASE_URL` in `apps/api/.env.deploy` to the connection string of the PostgreSQL you deploy with)           |
| `aws`         | The web app and the API both at http://localhost:3000 (the API is `/api` on the same origin) | `.env` at the top (read by the local `pnpm dev`) and `.env.aws` (deploy; one secret line)                                                                                                    | Try it locally (Floci; needs Docker) with `pnpm deploy:aws:local`; deploy for real with `pnpm deploy:aws`. The database (PostgreSQL on RDS) is created during the deploy |
| `node`        | The web app and the API both at http://localhost:3000 (the API is `/api` on the same origin) | `.env` at the top (read by the local `pnpm dev` and by `pnpm start`, which runs the production build locally; with PostgreSQL it also holds `POSTGRES_PASSWORD`, which `compose.yaml` reads) | `pnpm build:node`, then `pnpm start` (you can also ship it as a Docker image). The steps are in "Deploy to a Node.js server" in the created folder's `README.md`         |

You can browse the database with `pnpm db:studio` (Drizzle Studio) on every deploy target.

An app created with `--platform` has two secret files, `apps/api/.dev.vars` (local) and `apps/api/.env.deploy` (deploy), each holding one line, `PLATFORM_SECRET=` (empty; set it to the same value as on the platform side). The web app, the sign-in components and the sign-in tables follow the platform instead; how to run the platform locally, and what the platform side must guarantee, are in "Set up sign-in" in the created folder's `README.md`.

The local ports (web app 3000, server 8787) are set in one place: `WEB_PORT` and `API_PORT` in `apps/api/src/limits.ts` of the created app. If they clash with another app on the same computer, change them there only (for an app created with `--platform`, the ports of the local platform are in the same file as `PLATFORM_WEB_PORT` (web app, 3200) and `PLATFORM_API_PORT` (server, 8987)). The local secret file (`apps/api/.dev.vars` or `.env`) is not committed to git, so it does not exist right after you clone from GitHub; `pnpm dev` creates it when it is missing.

What is included: a pnpm + turbo monorepo; `apps/api` (Hono + Drizzle + better-auth); `apps/web` (TanStack Start + Tailwind CSS v4 + shadcn/ui + TanStack Query); `apps/mobile` (Expo; the same sign-in and notes as the web app); `packages/rpc` (typed hooks for Hono RPC); `packages/i18n` (Japanese and English text); ESLint, Prettier and husky (checks before commits and pushes); VS Code settings; GitHub Actions (they do not run on pushes and pull requests during development, only when changes land on `main`: CI, and on Cloudflare a `deploy.yml` that runs `pnpm deploy:cf` only when CI passes); `pnpm score` (a rough score for the code, measuring four items with tools and numbers: concision, duplication, the rules at the key points, and types and lint; `tools/score.mjs`); and `CLAUDE.md` / `AGENTS.md`. On AWS and Node.js servers it also includes a single Node.js server (`apps/server`) that serves the web app and the API together. The local secrets and the deploy secrets are created with different random values. How to use the app is in the `README.md` of the created folder.

## What changed in 0.6.0

- Apps you create no longer include unit tests. Gone: the sample tests (`apps/api/tests/`), `vitest` (and `miniflare`, which only the tests used), `vitest.config.ts`, the `test` scripts, and the `pnpm test` steps in the husky pre-push hook and in the GitHub Actions CI. The reason is that apps are now checked end to end, by running them for real; `CLAUDE.md` and `README.md` of a created app say so
- `pnpm score` now measures four items: concision, duplication, the rules at the key points, and types and lint. The "tests" item is gone; the wording of the other four items and the formula are unchanged
- Apps you created earlier are not changed. To drop the tests from one, delete `apps/api/tests/` and the `test` scripts, remove `vitest` (and `miniflare` in Cloudflare + SQLite apps) from `apps/api/package.json`, and replace `tools/score.mjs` and `SCORE_ITEMS` in `apps/api/src/limits.ts` with the new ones

## What changed in 0.5.1

- Apps for Cloudflare (Cloudflare + SQLite, Cloudflare + PostgreSQL and `--platform`) now include Hono's official CLI, `@hono/cli` (the `hono` command), in `apps/api`. An AI can list the routes (`hono routes`), send a request (`hono request`) and run a whole flow, such as sign up, add a note, list, delete, with cookies carried over (`hono batch`), without starting the server. `CLAUDE.md` of these apps has a section, "Check without starting the server", with commands you can paste as they are (the preparation, the `origin` header, and an example flow, for each database). `esbuild` is added next to it, so that `pnpm install` prints no peer dependency warning. Apps for AWS and a Node.js server do not include it: `hono request` and `hono batch` cannot reach the server's database there
- `hono diff` does not work in these apps (it cannot find `vite`, because the temporary folder it creates cannot see the `node_modules` at the top of the repository), so the section says not to use it. Checked with `@hono/cli` 1.0.0. See `CHANGELOG.md` for what was and was not checked

## What changed in 0.5.0

- You can choose the language, English or Japanese, when you create an app (`--lang en|ja`; an interactive run asks first, and `--yes` or no terminal uses your system language). The prompts, the messages, the docs of the new app (`README.md`, `CLAUDE.md`, `AGENTS.md`) and the text inside its code (test titles, tool output, git hook messages, workflow names, error messages) follow it. The screens already had both languages (`packages/i18n`) and are unchanged
- `pnpm start` of an app created with Node.js + PostgreSQL + Docker (`--deploy node --docker-db`) did not work; it does now. "Start the local database and run a command" is now a single script, `db:run` in `apps/api` (PGlite or Docker), and `pnpm dev` and `pnpm start` go through it
- An app created in Japanese differs from one from 0.4.1 only in these places: how `pnpm dev` and `pnpm start` are written for apps with PostgreSQL (they go through `db:run`; the behavior is the same, except that `pnpm start` with Docker is fixed as above), and a few sentences of its `README.md` and `CLAUDE.md` that did not match the code, which are corrected
- This `README.md` is now in English; the Japanese version is `README.ja.md`

## What changed in 0.4.1

- Hono is now version 5 (`hono ^5.0.0`; the installed version is 5.0.0). The deploy-target parts already use `@hono/*` (`@hono/aws-lambda`, `@hono/node-server`), so the only code that changed is `createMiddleware` (`hono/factory`), which Hono 5 deprecated, now `defineMiddleware` (`hono/handler`). The responses of the server are unchanged (checked by sending the same requests to an app on Hono 4 and to one on Hono 5)
- Apps you created earlier are not upgraded automatically. To upgrade one, change `hono` to `^5.0.0` and, if you use `createMiddleware`, replace it with `defineMiddleware` (`hono/handler`)

## What changed in 0.4.0

- Dependencies are now handled with [InferDI](https://inferdi.com). They are registered in one place, `apps/api/src/container.ts`, and routes get them with `c.var.di.get('notes')`. A model takes the database and returns a bundle of functions (`noteModel(db)`), and ESLint stops a route from importing a model directly. The glue that opens and closes a scope for each request is a short middleware in `apps/api/src/scope.ts`; it does not use the Hono part of InferDI (so it is not tied to the Hono version). The shape of the API (`AppType`) and its responses are unchanged
- Added a tool that replaces a single part in a test (`testApp` in `apps/api/tests/app.ts`), a sample of it (`log.test.ts`), and `scope.test.ts`, which checks that the scope opens and closes once per request
- `--platform`: the part that calls the platform is registered too, and the scheduled job (cleaning up deleted users) opens and closes a scope at its entry
- Added a note to `CLAUDE.md` of the created app about fields on server-rendered pages (a `<textarea defaultValue>` with an initial value has what you typed overwritten when the page starts up)
- Apps you created earlier do not get this automatically. To adopt it, compare with the `apps/api` of a newly created app

## What changed in 0.3.2

- The code of this scaffold now lives in a public repository (https://github.com/OotaShikou/create-hono-tanstack-start). From the npm page you can open the code, the change log and the place to report problems. The contents of created apps are the same as in 0.3.1

## What changed in 0.3.1

- On a server-rendered page (one without `ssr: false`), the submit button cannot be pressed until the page has started up. Before, pressing it right after opening made the browser submit the form normally: the URL got a `?`, the page reloaded and what you had typed was lost. The created app's `CLAUDE.md` and README now also state the rule that fields on such a page must keep what was typed before the page started up
- `--platform`: reads whether the platform can send email (`mail.ready` in `GET /api/session`) and puts it in `GET /api/me`. Where a screen says it notifies by email, the rule is to say, while email cannot be sent, that the email sender is not set up yet so email is not sent for now
- `--platform`: reads whether the platform accepts sign-ups (`open` in `GET /api/plans`). While it does not, the price section of the landing page and the note limit message say that paid plans are being prepared, and do not send people to change plans. The docs also state the rule that the route reading prices uses a read-only rate-limit binding, separate from the ones that write
- The license is now MIT (a `LICENSE` file was added). You can freely use both this command and the code of the apps it creates

## What changed in 0.3.0

- You now pick one deploy target (`--deploy cloudflare|aws|node`; the old `--aws` and `--node` no longer work). Only the files, dependencies and commands of the chosen target are included
- You can pick the database (PostgreSQL or SQLite; AWS supports only PostgreSQL). The local PostgreSQL is PGlite (default; needs no install) or Docker (`--docker-db`)
- Sign-in (better-auth; email and password) and the database (Drizzle) are included. As a sample, notes of the signed-in user (list, add, delete) are included
- Cloudflare runs on the official `cf` command (not wrangler). Deploying is one command, `pnpm deploy:cf`, and a GitHub Actions workflow that deploys when changes land on `main` is included
- Run with no flags, it lets you choose interactively. With `.`, it creates the app in the current folder. After creating, it runs `pnpm install`
- `--platform <name>` creates an app that asks a platform with shared sign-in and billing
- `pnpm score`, which measures a rough score for the code, is included
- Checks during development run locally in husky (before commits and pushes). GitHub Actions do not run on pushes and pull requests during development (they run when changes land on `main`)

## Issues and requests

Please open an issue on [GitHub Issues](https://github.com/OotaShikou/create-hono-tanstack-start/issues). The contents of this command (the creation steps, the template and the tests) are in the [repository](https://github.com/OotaShikou/create-hono-tanstack-start). Notes for changing it are in [DEVELOPMENT.md](https://github.com/OotaShikou/create-hono-tanstack-start/blob/main/DEVELOPMENT.md), and what changed in each version, with what was and was not verified, is in [CHANGELOG.md](https://github.com/OotaShikou/create-hono-tanstack-start/blob/main/CHANGELOG.md) (in Japanese).

## License

MIT (`LICENSE`). You can freely use the code of the apps this command creates. The created apps do not include a `LICENSE` file (they are the project of whoever created them, so that person chooses the license).
