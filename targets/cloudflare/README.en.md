## Running on Cloudflare

Both local development and deployment run on the official `cf` command.

| Location                       | Contents                                                                                                       |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `apps/api/src/worker.ts`       | The server's entry file specific to Cloudflare. The rest of the server code is shared                          |
| `deploy.cf.mjs`                | The whole deploy to Cloudflare (`pnpm deploy:cf`). The server part is `apps/api/deploy.mjs`                    |
| `tools/run.mjs`                | A helper of the deploy scripts that runs a command and stops if it fails                                       |
| `.husky/pre-push`              | Also runs a dry run of the server deploy when you touched the server, `packages`, `tools`, or `pnpm-lock.yaml` |
| `.github/workflows/ci.yml`     | CI (when changes reach `main`, called by `deploy.yml`). Also checks a dry run of the server deploy             |
| `.github/workflows/deploy.yml` | When changes reach `main`, runs CI, and runs `pnpm deploy:cf` only if CI passes                                |

A dry run of the deploy does not touch your Cloudflare account. `.husky/pre-push` always runs it when there is no branch to compare with, such as on the first push.

### Local development

- Server: http://localhost:<the API_PORT number>/api/health (the web app and server ports are `WEB_PORT` and `API_PORT` in `apps/api/src/limits.ts`; both Vite configs read them from there)
- Local secrets are in `apps/api/.dev.vars` (created automatically when the project is generated, and not tracked by git). If it is missing, `pnpm dev` creates it with a random `BETTER_AUTH_SECRET` (it prints one line saying so). To write it yourself, copy `apps/api/.dev.vars.example` and set `BETTER_AUTH_SECRET` to a random string of at least 32 characters
- After you change `apps/api/.dev.vars`, restart `pnpm dev`
- The server entry file (`apps/api/src/worker.ts`) tells the server, through `CLIENT_IP_HEADER`, to read the user's IP from the `cf-connecting-ip` header that Cloudflare adds (as the better-auth guide describes; without it, the rate limit is one count for everyone). The local `cf dev` does not add `X-Forwarded-For`; it sets `cf-connecting-ip` to `127.0.0.1`
- The callback URLs for signing in with Google or GitHub are `http://localhost:<the API_PORT number>/api/auth/callback/google` and `…/github` locally
- The port of the web app's `preview` (`pnpm --filter @app/web preview`; it lets you look at a production-style build locally) is `CLOUDFLARE_PREVIEW_PORT` in `apps/api/src/limits.ts` (`WEB_PORT` plus 5790; `strictPort`)
- `WEB_ORIGIN` (the web app URL) is needed because the web app and the server are separate Workers. When you deploy, `pnpm deploy:cf` appends it to `apps/api/.env.deploy`
- Do not import files that the server code also reads, such as `src/limits.ts`, from `apps/api/cloudflare.config.ts`. `@cloudflare/vite-plugin` hides the files that the config file reads from the dev server (`server.fs.deny`), so the `pnpm dev` server fails to start with `Failed to load url /src/limits.ts ... Does the file exist?`, and without the extension it fails with `Cannot find module` at the step that applies migrations. Write the numbers the config file needs directly in it, and keep them equal to the constants in `limits.ts`

### Commands

| Command                                           | What it does                                                                                                                                                                               |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm build`                                      | Builds the web app for deployment. It needs the deployed server's URL (`VITE_API_URL`), so before the first deploy it fails as it is (to check the build locally, use `build:local` below) |
| `pnpm --filter @app/web build:local`              | Builds the web app on the assumption that the server is on `localhost` (`API_PORT`). It does not deploy; it is for checking locally                                                        |
| `pnpm deploy:cf`                                  | Prepares the database, applies migrations, and deploys the server and the web app to Cloudflare                                                                                            |
| `pnpm --filter @app/api exec cf deploy --dry-run` | A dry run of the server deploy. It does not touch your Cloudflare account                                                                                                                  |

## Deploy to Cloudflare

Cloudflare operations are done with the official [`cf` command](https://developers.cloudflare.com/cf/) (it is already a dependency, so you do not need to install it again). The web app and the server are deployed as separate Workers. The Worker names are the `name` in each `cloudflare.config.ts`: `my-app-api` for the server and `my-app-web` for the web app.

### Deploy from your machine

[cloudflare-postgres] First, write the connection string of the deployed PostgreSQL database after `DATABASE_URL=` in `apps/api/.env.deploy` (see "Use on Cloudflare" in the "Cloudflare database (PostgreSQL)" section below).

1. Sign in to Cloudflare with `pnpm --filter @app/api exec cf auth login`
2. Run `pnpm deploy:cf`

The secrets for deployment are in `apps/api/.env.deploy` (when the project is generated, `BETTER_AUTH_SECRET` gets a random production value; it is not tracked by git).

`pnpm deploy:cf` does the following, in order.

1. Prepares the database and applies migrations (it uses a database with the same name if there is one, and creates one if there is not)
2. Deploys the server
3. Deploys the web app with the server URL embedded
4. Only the first time, appends the deployed URLs (such as `WEB_ORIGIN`) to `apps/api/.env.deploy` and deploys the server again. After this, sign-in works
5. Prints the web app URL on one line

[cloudflare-sqlite] The database in step 1 is D1 (see "Use on Cloudflare" in the "Cloudflare database (D1)" section below).
[cloudflare-postgres] The database in step 1 is PostgreSQL, accessed through Hyperdrive (see "Use on Cloudflare" in the "Cloudflare database (PostgreSQL)" section below).

From the second time on, the same `pnpm deploy:cf` alone replaces the code and applies table changes (migrations).

Things to watch for:

- The production `BETTER_AUTH_SECRET` is a different value from the one in your local `.dev.vars`. When you clone this repository on another computer, do not create a new one; copy `apps/api/.env.deploy` from the original computer (if the value changes, everyone who is signed in is signed out). If you run `pnpm deploy:cf` without the file, it stops and tells you how to write it
- To use your own domain, change `BETTER_AUTH_URL` (server) and `WEB_ORIGIN` (web app) in `apps/api/.env.deploy` to those URLs, and run `pnpm deploy:cf` again
- To sign in with Google or GitHub, also write `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, and `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`, in `apps/api/.env.deploy`, and run `pnpm deploy:cf`
- The sign-in attempt rate limit (better-auth) works on the deployed Worker (through `cf-connecting-ip` in "Local development" above) and does not work in the local `cf dev`
- Password hashing (scrypt) takes about 65 milliseconds for both account creation and sign-in in the local `cf dev` (the same as on Node.js), and the Cloudflare free plan has a short CPU time limit per request (10 milliseconds), so requests may fail by exceeding it. According to [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), occasional overruns are tolerated, but repeated overruns stop with Error 1102 (`Worker exceeded resource limits`). If sign-in starts failing, switch to a paid plan
- In the local `cf dev`, a POST without an Origin, such as one sent with `curl`, gets a `Sec-Fetch-Mode` header when it passes through Vite, so it returns 403 (`MISSING_OR_NULL_ORIGIN`) (browsers are not affected)
- The same goes for changing a secret: edit `apps/api/.env.deploy` and run `pnpm deploy:cf`. For only the server, run `pnpm --filter @app/api run deploy --secrets-file .env.deploy` (without `--secrets-file`, it leaves the secrets as they are and only prepares the database, applies migrations, and replaces the code); for only the web app, run `VITE_API_URL=<server URL> pnpm --filter @app/web run deploy` (without `VITE_API_URL`, the build stops)
- The dry run that checks only the shape (`pnpm --filter @app/api exec cf deploy --dry-run`; no sign-in needed) does not read your sign-in credentials, does not call the Cloudflare API, and does not create resources. The only things that go out are the anonymous usage data and a check for a newer version of `cf` (npm; at most once a day; it does not run in CI)
- To turn off `cf`'s anonymous usage data, set the environment variable `CF_SEND_TELEMETRY=false` (or `DO_NOT_TRACK=1`) (both are in `globalPassThroughEnv` in `turbo.json`, so they also reach it through commands that run turbo). turbo does not pass environment variables that `turbo.json` does not list to its tasks, so to pass other variables to `pnpm dev`, add their names to `passThroughEnv` of `dev` in `turbo.json`

### Deploy on every merge to main with GitHub Actions

`.github/workflows/deploy.yml` runs CI (`.github/workflows/ci.yml`) when changes reach `main` and when you press **Run workflow** for "Deploy to Cloudflare" in Actions, and runs `pnpm deploy:cf` only if CI passes. Nothing runs on pushes or pull requests during development (so that it does not use up the GitHub Actions free quota). While the values are not registered, only CI runs and the deploy job is skipped (the `ready` job; the skip is shown in the summary of that run).

Register the following under **Settings** > **Secrets and variables** > **Actions** in the repository.

- [cloudflare-sqlite] The **Secrets** `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`: an API token from Cloudflare with the Workers Scripts Edit and D1 Edit permissions, and the account ID. Until both are registered, the deploy is skipped
- [cloudflare-postgres] The **Secrets** `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`: an API token from Cloudflare with the Workers Scripts Edit and Hyperdrive Edit permissions, and the account ID. Until both are registered, the deploy is skipped
- The **Secrets** `BETTER_AUTH_SECRET`: the secret that protects sign-in data. Register the value in your local `apps/api/.env.deploy` as it is (a different value signs everyone out). If you run the workflow with only the two values above registered, the deploy job stops without deploying anything and tells you how to register it (the run turns red)
- [cloudflare-postgres] The **Secrets** `DATABASE_URL`: the connection string of the deployed PostgreSQL database
- The **Variables** `BETTER_AUTH_URL` and `WEB_ORIGIN` (only when you use your own domain): the URLs of the server and the web app. If you stay on `workers.dev`, you do not need to register them (`pnpm deploy:cf` works them out from the URLs of the deployed Workers and appends them to `apps/api/.env.deploy`)

For the first deploy, run `pnpm deploy:cf` locally or press **Run workflow** in Actions.

[cloudflare-sqlite] **What has been run on GitHub stops here.** The checks (CI) and the part that skips the deploy while the values are not registered (the `ready` check and `needs`) were run on a real GitHub, with a Cloudflare + D1 app created with this template, in a private repository. A deploy with the values registered and a deploy to a real Cloudflare account have not been run yet (this includes how the secrets are passed). An app created with `--platform` has not been run on a real GitHub.
[cloudflare-postgres] **This combination (Cloudflare + PostgreSQL) has not been run on GitHub yet.** The checks (CI) and the part that skips the deploy while the values are not registered (the `ready` check and `needs`) were run on a real GitHub, with a Cloudflare app that uses a different database, in a private repository. A deploy with the values registered and a deploy to a real Cloudflare account have not been run yet (this includes how the secrets are passed).
