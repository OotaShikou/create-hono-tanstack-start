## Running on Cloudflare

Both local development and deployment run on the official `cf` command. Node.js 26.12 or later is required (the `cf` command requires it).

| Location                       | Contents                                                                                                                                                                                                                                                              |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/api/src/worker.ts`       | The server's entry file that is specific to Cloudflare. The rest of the server code is the same for every deploy target                                                                                                                                               |
| `deploy.cf.mjs`                | The script that runs the whole deploy to Cloudflare (`pnpm deploy:cf`). It prepares the database and applies migrations, then deploys the server, then the web app. The server part is `apps/api/deploy.mjs`                                                          |
| `tools/run.mjs`                | A helper used by the deploy scripts (`deploy.cf.mjs` and `apps/api/deploy.mjs`) that runs a command and stops if it fails                                                                                                                                             |
| `apps/api/vitest.config.ts`    | An empty config. It keeps vitest from loading the Cloudflare plugin in `vite.config.ts`                                                                                                                                                                               |
| `.husky/pre-push`              | Before a push, only if you changed the server (`apps/api`), `packages`, `tools`, or `pnpm-lock.yaml` (or when there is no branch to compare with, such as on the first push), it also runs a dry run of the server deploy (it does not touch your Cloudflare account) |
| `.github/workflows/ci.yml`     | CI (runs when changes reach `main`; the `deploy.yml` below calls it). It also checks a dry run of the server deploy (it does not touch your Cloudflare account)                                                                                                       |
| `.github/workflows/deploy.yml` | When changes reach `main`, it runs CI, and runs `pnpm deploy:cf` only if CI passes (see "Deploy on every merge to main with GitHub Actions" below)                                                                                                                    |

### Local development

- Server: http://localhost:8787/api/hello (the web app and server ports are `WEB_PORT` and `API_PORT` in `apps/api/src/limits.ts`; both Vite configs read them from there)
- Local secrets are in `apps/api/.dev.vars` (created automatically when the project is generated, and not tracked by git). Because it is not tracked by git, the file does not exist right after you clone from GitHub, but if it is missing, `pnpm dev` creates it with a random `BETTER_AUTH_SECRET` (it prints one line saying so). To write it yourself, copy `apps/api/.dev.vars.example` to `apps/api/.dev.vars` and set `BETTER_AUTH_SECRET` to a random string of at least 32 characters
- After you change `apps/api/.dev.vars`, restart `pnpm dev`
- The server entry file (`apps/api/src/worker.ts`) tells the server, through `CLIENT_IP_HEADER`, to read the user's IP from the `cf-connecting-ip` header that Cloudflare adds (as the better-auth guide describes). This makes the sign-in attempt rate limit count per user IP (without it, everyone shares one count). The local `cf dev` does not add `X-Forwarded-For`; it sets `cf-connecting-ip` to `127.0.0.1`
- The callback URLs for signing in with Google or GitHub are `http://localhost:8787/api/auth/callback/google` and `http://localhost:8787/api/auth/callback/github` locally (8787 is the `API_PORT` number)
- The port of the web app's `preview` (`pnpm --filter @app/web preview`; it lets you look at a production-style build locally) is `CLOUDFLARE_PREVIEW_PORT` in `apps/api/src/limits.ts` (`WEB_PORT` plus 5790; 8790 by default). If you change `WEB_PORT`, it changes with it. If the port is in use, it stops instead of silently moving to another one (`strictPort`)
- `WEB_ORIGIN` (the web app URL) is needed because the web app and the server are separate Workers. When you deploy, `pnpm deploy:cf` appends it to `apps/api/.env.deploy`
- Do not import files that the server code (`apps/api/src`) also reads, such as `src/limits.ts`, from `apps/api/cloudflare.config.ts`. `@cloudflare/vite-plugin` hides the files that the config file reads from the dev server (`server.fs.deny`), so the `pnpm dev` server fails to start with `Failed to load url /src/limits.ts ... Does the file exist?` (if you write `./src/limits` without the extension, it fails with `Cannot find module` at the step that applies migrations). Write the numbers the config file needs (such as rate limit values) directly in the config file, and check in a test that they match the constants in `limits.ts` (see "Add rate limits to routes that need no sign-in" below)
- When a test calls the config (`import config from '../cloudflare.config'` and then `config({ ... })`), the argument needs both `mode` and `isPreview` (`config({ mode: 'production', isPreview: false })`). Without `isPreview`, `pnpm typecheck` fails with `Property 'isPreview' is missing` (`vitest` does not check types, so the test itself passes)

### Commands

| Command                                           | What it does                                                                                                                        |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm --filter @app/web build:local`              | Builds the web app on the assumption that the server is on `localhost` (`API_PORT`). It does not deploy; it is for checking locally |
| `pnpm deploy:cf`                                  | Prepares the database, applies migrations, and deploys the server and the web app to Cloudflare                                     |
| `pnpm --filter @app/api exec cf deploy --dry-run` | A dry run of the server deploy. It does not touch your Cloudflare account                                                           |

### Add a scheduled job (cron)

To run a Worker at fixed times, add two things: the config and the `scheduled` handler of the Worker.

1. In `apps/api/cloudflare.config.ts`, add `triggers` to the `import` (`import { bindings, defineConfig, triggers } from 'cf/config'`), and write `triggers: [triggers.scheduled({ schedule: '*/5 * * * *' })]` in `worker` (an example that runs every 5 minutes; cron syntax is described in [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/))
2. Add `scheduled` to the `export default` in `apps/api/src/worker.ts`. A scheduled call does not go through the Hono app, so create the database from `env` the same way `fetch` does (see "Use the database in a scheduled job (cron)" below for how to write it). To use dependencies such as models (the ones that routes receive through `c.var.di`), open a scope yourself with `openScope({ ...env, db })` (`apps/api/src/container.ts`) and close it with `await scope.dispose()` when you are done

To run it once locally, keep `pnpm dev` running and POST to the Local Explorer of the server (served on `API_PORT`, 8787 by default). `worker` is the Worker name (`name` in `apps/api/cloudflare.config.ts`), `cron` is required, and `scheduled_time` (epoch milliseconds) is optional. `console.log` inside `scheduled` appears in the `pnpm dev` output.

```bash
curl -X POST 'http://localhost:8787/cdn-cgi/local/explorer/api/local/scheduled?worker=my-app-api' \
  -H 'content-type: application/json' -d '{"cron":"*/5 * * * *"}'
```

Deploy as before, with `pnpm deploy:cf` (`cf deploy` registers the cron schedule too; behavior on a deployed Worker is not verified).

### Add rate limits to routes that need no sign-in

Routes that can be opened without signing in (the routes you add to `PUBLIC_ROUTES` in `apps/api/tests/routes.test.ts`) use database reads and other resources when they are hit repeatedly. To cap how many times one IP can open them, using Cloudflare's rate limit (the Rate Limiting binding), add the following in this order.

1. Add `PUBLIC_LIMITER: bindings.rateLimit({ namespace: '2001', simple: { limit: 30, period: 60 } })` to `worker.env` in `apps/api/cloudflare.config.ts`. `period` can only be 10 or 60 (seconds). Write `namespace` as a positive integer in a string, and use a value that does not collide with other Workers in the same Cloudflare account (bindings with the same value share the count for the same IP, even when the Workers are different)
2. In `apps/api/src/limits.ts`, put the same numbers as the constants `PUBLIC_RATE_LIMIT` (30) and `PUBLIC_RATE_PERIOD_SECONDS` (60). The config file cannot read `limits.ts` (see "Local development" above), so the numbers are written in two places, and the test in step 5 checks that they match
3. Add the type `PUBLIC_LIMITER?: { limit: (options: { key: string }) => Promise<{ success: boolean }> }` to `Bindings` in `apps/api/src/bindings.ts`. Write the type by hand so that no Cloudflare-only types come into `apps/api/src`. The `?` is for environments without the binding (such as local tests). The Worker entry file (`apps/api/src/worker.ts`) passes all of `env` to the server and also passes the name of the IP header as `CLIENT_IP_HEADER` (`cf-connecting-ip`), so there is nothing to add in the entry file
4. At the start of the request, read the IP from the header named by `c.env.CLIENT_IP_HEADER` and check `success` of `c.env.PUBLIC_LIMITER.limit({ key: <IP> })`. If the IP is unknown or the binding is missing, do not block. If the limit is exceeded, return 429 with `Retry-After` (`PUBLIC_RATE_PERIOD_SECONDS`). **With one or two routes, the simple way is to return the 429 from the route handler.** A 429 returned by middleware is not part of the Hono RPC response type, so comparing `res.status === 429` in a hook causes a type error (when you return it from the handler, 429 is added to the type; for a 429, the message that `rpcError` shows is `rpc.tooMany`, "Too many requests"). **If several routes need no sign-in and all of them get the same limit, it is fine to return the 429 from a gatekeeper (middleware).** In that case, the hook first receives the status as a number with `const status: number = res.status` and then compares `status === 429` (comparing a value that is not in the type directly causes a type error)
5. In tests, pass a fake that only counts, instead of the binding, to `env`, and check that the call over the limit gets a 429 with `Retry-After` and that a different IP gets through. Check the config values by testing that `config({ mode: 'production', isPreview: false }).worker.env.PUBLIC_LIMITER.simple` equals `{ limit: PUBLIC_RATE_LIMIT, period: PUBLIC_RATE_PERIOD_SECONDS }` (the reason `isPreview` is needed is in "Local development" above)

It also works with `pnpm dev` locally (with the numbers above, the 31st call and every call after it get a 429 with `Retry-After: 60`). According to Cloudflare's documentation, counting is done per Cloudflare location (data center), not as a worldwide total, and it is approximate (a few calls over the limit may get through). Blocked calls are not added to the count. Not verified on a deployed Cloudflare.

**Split bindings by purpose (do not put everything behind one binding).** A rate limit only counts the calls per key (an IP or a user id) and does not look at what the call does. If you apply a binding with a low limit (for example, 6 per minute) chosen for heavy operations (fetching from outside, calling an AI, and so on) to ordinary writes too, it blocks after you add just a few notes. Split them into the following three, as separate bindings (with a different `namespace` for each).

- Heavy operations: a low limit (for example, 6 per minute). The key is the signed-in user's id
- A signed-in user's ordinary writes: 60 per minute. The key is the signed-in user's id
- Routes without sign-in: per user IP (the steps above; for example, 30 per minute). Use a key that cannot collide with a user's id, such as `ip:<address>`

Read-only routes do not go behind a write binding. Give them a separate binding with a loose limit (for example, 120 per minute), or leave them without one. Read-only routes that can be opened without signing in (such as the routes a landing page loads) also do not go behind the low limit for routes without sign-in; put them behind this read-only binding (if they share one binding, simply loading the page repeatedly uses up the count for writes and submissions). **Choose limits that normal use never reaches** (with `pnpm dev` locally, press add and delete about 20 times in a row and check that no 429 appears). This sample has no bindings at all (the sample's note writes are not counted).

## Deploy to Cloudflare

Cloudflare operations are done with the official [`cf` command](https://developers.cloudflare.com/cf/) (it is already a dependency, so you do not need to install it again). The web app and the server are deployed as separate Workers. The Worker names are the `name` in each `cloudflare.config.ts`: `my-app-api` for the server and `my-app-web` for the web app.

### Deploy from your machine

[cloudflare-postgres] First, write the connection string of the deployed PostgreSQL database after `DATABASE_URL=` in `apps/api/.env.deploy` (see "Use on Cloudflare" in the "Cloudflare database (PostgreSQL)" section below).

1. Sign in to Cloudflare with `pnpm --filter @app/api exec cf auth login`
2. Run `pnpm deploy:cf`

`apps/api/.env.deploy` is the file where you write the secrets for deployment. It is created automatically when the project is generated (with a random production value for `BETTER_AUTH_SECRET`), and because it matches `.env.*`, it is not tracked by git.

`pnpm deploy:cf` does the following, in order.

1. Prepares the database and applies migrations (it uses a database with the same name if there is one, and creates one if there is not)
2. Deploys the server
3. Deploys the web app with the server URL embedded
4. Only the first time, appends the deployed URLs (such as `WEB_ORIGIN`; see "Things to watch for" below) to `apps/api/.env.deploy` and deploys the server again. After this, sign-in works
5. Prints the web app URL on one line

[cloudflare-sqlite] The database in step 1 is D1 (see "Use on Cloudflare" in the "Cloudflare database (D1)" section below).
[cloudflare-postgres] The database in step 1 is PostgreSQL, accessed through Hyperdrive (see "Use on Cloudflare" in the "Cloudflare database (PostgreSQL)" section below).

From the second time on, the same `pnpm deploy:cf` alone replaces the code and applies table changes (migrations).

Things to watch for:

- The production `BETTER_AUTH_SECRET` is a different value from the one in your local `.dev.vars`. When you clone this repository on another computer, do not create a new one; copy `apps/api/.env.deploy` from the original computer (if the value changes, everyone who is signed in is signed out). If you run `pnpm deploy:cf` without the file, it stops and tells you how to write it
- To use your own domain, change `BETTER_AUTH_URL` (server) and `WEB_ORIGIN` (web app) in `apps/api/.env.deploy` to those URLs, and run `pnpm deploy:cf` again
- To sign in with Google or GitHub, also write `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, and `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`, in `apps/api/.env.deploy`, and run `pnpm deploy:cf`
- The sign-in attempt rate limit works on the deployed Worker. The Worker entry file (`apps/api/src/worker.ts`) passes the name of the header that holds the user's IP (`cf-connecting-ip`) to the server, and `apps/api/src/auth.ts` turns the limit on when `BETTER_AUTH_URL` is not `localhost`. The count is kept in the `rate_limit` table in the database, so every machine sees the same count even if Cloudflare spreads requests across many machines. It does not work in the local `cf dev`
- Password hashing (scrypt) takes about 65 milliseconds for both account creation and sign-in in the local `cf dev` (the same as on Node.js). The Cloudflare free plan has a short CPU time limit per request (10 milliseconds), so requests may fail by exceeding it. According to Cloudflare's documentation ([Workers limits](https://developers.cloudflare.com/workers/platform/limits/)), occasional overruns are tolerated, but repeated overruns stop with Error 1102 (`Worker exceeded resource limits`). If sign-in starts failing, switch to a paid plan
- In the local `cf dev`, a POST without an Origin, such as one sent with `curl`, gets a `Sec-Fetch-Mode` header when it passes through Vite, so it returns 403 (`MISSING_OR_NULL_ORIGIN`). Browsers are not affected
- The same goes for changing a secret: edit `apps/api/.env.deploy` and run `pnpm deploy:cf`. To redeploy only the server, run `pnpm --filter @app/api run deploy --secrets-file .env.deploy`. `pnpm --filter @app/api run deploy` without `--secrets-file` leaves the secrets as they are and only prepares the database, applies migrations, and replaces the code
- To redeploy only the web app, run `VITE_API_URL=<server URL> pnpm --filter @app/web run deploy`. Without `VITE_API_URL`, the build stops so that you do not deploy a build that still points at `localhost`
- To check the deploy setup before deploying, run `pnpm --filter @app/api exec cf deploy --dry-run` (no sign-in needed). The dry run does not read your sign-in credentials, does not call the Cloudflare API, and does not create resources such as a database. The only things that go out are the anonymous usage data (see the next item) and a check for a newer version of `cf` (npm; at most once a day; it does not run in CI)
- `cf` sends anonymous usage data. To turn it off, set the environment variable `CF_SEND_TELEMETRY=false` (or `DO_NOT_TRACK=1`)

### Deploy on every merge to main with GitHub Actions

`.github/workflows/deploy.yml` runs CI (`.github/workflows/ci.yml`) when changes reach `main` and when you press **Run workflow** for "Deploy to Cloudflare" in Actions, and runs `pnpm deploy:cf` only if CI passes. Nothing runs on pushes or pull requests during development (so that it does not use up the GitHub Actions free quota). While the values are not registered, only CI runs and the deploy job is skipped (the `ready` job; the skip is shown in the summary of that run).

Register the following under **Settings** > **Secrets and variables** > **Actions** in the repository.

- [cloudflare-sqlite] The **Secrets** `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`: an API token from Cloudflare with the Workers Scripts Edit and D1 Edit permissions, and the account ID. Until both are registered, the deploy is skipped
- [cloudflare-postgres] The **Secrets** `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`: an API token from Cloudflare with the Workers Scripts Edit and Hyperdrive Edit permissions, and the account ID. Until both are registered, the deploy is skipped
- The **Secrets** `BETTER_AUTH_SECRET`: the secret that protects sign-in data. Register the value in your local `apps/api/.env.deploy` as it is (a different value signs everyone out)
- [cloudflare-postgres] The **Secrets** `DATABASE_URL`: the connection string of the deployed PostgreSQL database
- The **Variables** `BETTER_AUTH_URL` and `WEB_ORIGIN` (only when you use your own domain): the URLs of the server and the web app. If you stay on `workers.dev`, you do not need to register them (`pnpm deploy:cf` works them out from the URLs of the deployed Workers and appends them to `apps/api/.env.deploy`)

For the first deploy, run `pnpm deploy:cf` locally or press **Run workflow** in Actions. **This workflow has not actually run on GitHub Actions yet.** Deploying to real Cloudflare is not verified either (including the `ready` check in GitHub Actions, `needs`, and how the secrets are passed).

### Connect GitHub to deploy automatically on every push

When you connect a GitHub repository to Cloudflare [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/), every push triggers a build and a deploy automatically. The web app and the server are separate Workers, so you connect the same repository twice ([how to connect a monorepo](https://developers.cloudflare.com/workers/ci-cd/builds/advanced-setups/#monorepos)). First, finish "Deploy from your machine" above once (the secrets, the database, and the URLs are used as they are).

1. In the Cloudflare dashboard, connect this repository from **Settings** > **Builds** > **Connect** of each Worker
2. Enter the following settings

   | Setting        | Server            | Web app         |
   | -------------- | ----------------- | --------------- |
   | Root directory | `apps/api`        | `apps/web`      |
   | Build command  | Leave empty       | Leave empty     |
   | Deploy command | `pnpm run deploy` | `npx cf deploy` |

3. Add database permissions to the API token that the server build uses (see "Things to watch for" below)

Things to watch for:

- Make the Worker name the same as the `name` in the `cloudflare.config.ts` in that Root directory
- The server's Deploy command `pnpm run deploy` is the same as the server part of the local `pnpm deploy:cf`. It deploys the server after preparing the database and applying migrations, so new migrations are applied on every push too. It does not pass `--secrets-file`, so the secrets from your local deploy remain
- [cloudflare-sqlite] The build creates a D1 database and applies migrations, so the API token that the server build uses needs permissions. The token that Cloudflare creates automatically has only edit permissions for Workers Scripts, KV, R2, and similar, and does not include D1 (the official [Workers Builds configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/#api-token)). Under **Settings** > **Builds** > **API token**, create a token with **D1 Edit** added from **My Profile** > **API Tokens**, and select it
- [cloudflare-postgres] The build creates a Hyperdrive and applies migrations, so the API token that the server build uses needs permissions. The token that Cloudflare creates automatically has only edit permissions for Workers Scripts, KV, R2, and similar, and does not include Hyperdrive (the official [Workers Builds configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/#api-token)). Under **Settings** > **Builds** > **API token**, create a token with **Hyperdrive Edit** added from **My Profile** > **API Tokens**, and select it
- If the account cannot be narrowed down to one, `cf` stops ([Use cf in CI](https://developers.cloudflare.com/cf/ci/#provide-credentials)). If it stops, add `CLOUDFLARE_ACCOUNT_ID` to **Build variables and secrets**
- [cloudflare-postgres] The server's `DATABASE_URL` (the connection string of the deployed database) is a value used only at build time. Add it as a secret to the server's **Build variables and secrets**. It does not go into the Worker
- **The Workers Builds settings in this section have not been run on Workers Builds, so they are not verified** (the API token permissions, `CLOUDFLARE_ACCOUNT_ID`, and that `pnpm run deploy` works in the build environment). They are written to match the official documentation
- The web app's `VITE_API_URL` (the server URL) is a value that is embedded into the web app at build time. It is not a runtime variable, so add it to the web app's **Settings** > **Builds** > **Build variables and secrets**. Without it, the web app build stops
- How to deploy from GitHub Actions is described in [Use cf in CI](https://developers.cloudflare.com/cf/ci/)
