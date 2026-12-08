## Cloudflare

- **The server entry file is `apps/api/src/worker.ts` (Cloudflare Workers).** Do not write Cloudflare-only types or APIs anywhere except `worker.ts`.
- **Do not use the Cloudflare module (`hono/cloudflare-workers`).** It moved out of `hono` in Hono 5, so `hono/cloudflare-workers` does not exist. When you need it, use `@hono/cloudflare-workers`.
- **The web app overrides the server URL with `VITE_API_URL`.** If `VITE_API_URL` is missing in a production build, `apps/web/vite.config.ts` stops the build so that you do not deploy a build that still points at `localhost` (it does not stop when the environment variable `LOCAL_BUILD` is set). To check a build locally, use `pnpm --filter @app/web build:local` (`LOCAL_BUILD=1 cf build`; with no `VITE_API_URL`, it points at `DEFAULT_API_URL`, which is `localhost` on `API_PORT`. `cf build` does not accept `--mode`, so the split uses an environment variable instead of a mode).
- **The local secrets are in `apps/api/.dev.vars`, and the secrets for Cloudflare are in `apps/api/.env.deploy`.** `pnpm deploy:cf` passes them with `--secrets-file`. See "Deploy to Cloudflare" in the README. If `.dev.vars` is missing, `pnpm dev` creates it (`dev:env` in `apps/api/package.json`). Do not create `.env.deploy` (it holds production values, so copy the one from the original computer).
- **Use the `cf` command for Cloudflare operations.** The config is each app's `cloudflare.config.ts`. Deploy with `pnpm deploy:cf` (it also prepares the database and applies migrations). Run commands that touch your account (`cf auth login`, `pnpm deploy:cf`, `cf deploy` that is not a dry run, and so on) only when a person asks.
- **The deploy on `main` is run by `.github/workflows/deploy.yml`.** It runs `pnpm deploy:cf` only if CI (`ci.yml`; it is called by `deploy.yml` and does not run by itself) passes, and it skips the deploy job (`ready`) while `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are not registered. Do not add `pull_request` or pushes to branches other than `main` to the workflow (so that development does not use up the GitHub Actions free quota).
- **Leave `apps/api/vitest.config.ts` as an empty config.** It keeps vitest from loading the Cloudflare plugin in `vite.config.ts` (if it loads it, the test tries to start a server inside the test and fails).
- **Split rate limit bindings by purpose.** Use separate bindings (with a different `namespace` for each) for heavy operations (a low limit), a signed-in user's ordinary writes (60 per minute; the key is the user id), and routes without sign-in (per IP; the key is `ip:<address>`). If one binding covers everything, the low limit meant for heavy operations hits ordinary writes and blocks after a few. Read-only routes (including routes that can be opened without signing in and that a page loads) do not go behind the write or submission bindings; give them a separate binding with a loose limit (for example, 120 per minute), or leave them without one. Choose limits that normal use never reaches (press add and delete about 20 times in a row and check that no 429 appears). The sample has no bindings. For the steps, see "Add rate limits to routes that need no sign-in" in the README.

### Checks on Cloudflare

```bash
pnpm --filter @app/api exec cf deploy --dry-run   # Dry run of the server deploy (does not touch your Cloudflare account)
```

`pnpm check:routes` does not need `VITE_API_URL`.
