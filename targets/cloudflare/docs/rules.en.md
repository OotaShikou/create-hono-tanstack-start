## Cloudflare

- **The server entry file is `apps/api/src/worker.ts` (Cloudflare Workers).** Do not write Cloudflare-only types or APIs anywhere except `worker.ts`. `hono/cloudflare-workers` no longer exists in Hono 5, so when you need it, use `@hono/cloudflare-workers`.
- **The web app overrides the server URL with `VITE_API_URL`** (if it is missing in a production build, `apps/web/vite.config.ts` stops the build; it does not stop when the environment variable `LOCAL_BUILD` is set). To check a build locally, use `pnpm --filter @app/web build:local` (`cf build` does not accept `--mode`, so the split uses an environment variable).
- **The local secrets are in `apps/api/.dev.vars` (if it is missing, `pnpm dev` creates it), and the secrets for Cloudflare are in `apps/api/.env.deploy` (`pnpm deploy:cf` passes them with `--secrets-file`).** Do not create `.env.deploy`; copy the one from the original computer ("Deploy to Cloudflare" in the README).
- **Put the values that `deploy.cf.mjs` appends to `apps/api/.env.deploy` into `process.env` too** (GitHub Actions passes a Variable that is not registered as an empty environment variable, and `cf deploy --secrets-file` lets it override the value in the file, so without this the appended `BETTER_AUTH_URL` and `WEB_ORIGIN` would be uploaded empty).
- **Use the `cf` command for Cloudflare operations; the config is each app's `cloudflare.config.ts`.** Run commands that touch your account (`cf auth login`, `pnpm deploy:cf`, `cf deploy` that is not a dry run, and so on) only when a person asks.
- **The deploy on `main` is run by `.github/workflows/deploy.yml`** (it runs `pnpm deploy:cf` only if the CI it calls, `ci.yml`, passes, and skips it while `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are not registered). Do not add `pull_request` or pushes to branches other than `main` to the workflow (so that development does not use up the free GitHub Actions quota).
- **Split rate limit bindings by purpose** (the sample has none). Use separate bindings (with a different `namespace` each) for heavy operations (a low limit), a signed-in user's ordinary writes (60 per minute; the key is the user id), and routes without sign-in (per IP; the key is `ip:<address>`) (with one binding, ordinary writes stop at the low limit meant for heavy operations). Do not put read-only routes (including routes that can be opened without signing in and that a page loads) behind the write or submission bindings; give them a separate binding with a loose limit (for example, 120 per minute), or none. Choose limits where pressing add and delete about 20 times in a row gives no 429.
- **A 429 returned by middleware is not part of Hono RPC's types, so a hook receives the status as `const status: number = res.status` before comparing.** Bindings with the same `namespace` share the count even across different Workers (use a value that no other Worker in the same account uses). `period` can only be 10 or 60 (seconds).

### Checks on Cloudflare

```bash
pnpm --filter @app/api exec cf deploy --dry-run   # Dry run of the server deploy (does not touch your Cloudflare account)
```

`pnpm check:routes` does not need `VITE_API_URL`.
