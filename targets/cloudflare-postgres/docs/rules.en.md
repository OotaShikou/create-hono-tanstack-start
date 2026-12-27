## Cloudflare database (PostgreSQL)

- **A deploy (`pnpm deploy:cf`, or `pnpm --filter @app/api run deploy --secrets-file .env.deploy` if you deploy only the server) applies migrations to the deployed database.**
- **On Cloudflare, use a Hyperdrive with caching turned off** (with the default, reads return results up to 60 seconds old; the deploy command, `apps/api/deploy.mjs`, turns it off when it creates the Hyperdrive; how to turn it off when you recreate it in the dashboard is in "Use on Cloudflare" in the README).
- **Do not put `DATABASE_URL` from `.env.deploy` into the Worker's secrets** (`--secrets-file` turns every value in the file into a secret, so go through `apps/api/deploy.mjs`, which passes a copy without it, and do not run `cf deploy --secrets-file .env.deploy` directly).

## Check without starting the server

Check the API without starting the server, with the `hono` command (`@hono/cli`) (from the top of the repository; it uses the same local database and `apps/api/.dev.vars` as `pnpm dev`). When `pnpm dev` is not running, first start `pnpm --filter @app/api db` in the background, and stop it when you are done (do not use `db:run`). The 54320 in `DATABASE_URL` is the number of the local database, so if you change that, change it here too.

```bash
export DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54320/postgres
pnpm --filter @app/api dev:env && pnpm --filter @app/api exec drizzle-kit migrate
pnpm --filter @app/api exec hono routes --plain -e pg
pnpm --filter @app/api exec hono request /api/health --compact
```

Send a signed-in flow in one `hono batch` (it carries cookies over; a POST to `/api/auth/*` needs `-H 'origin: http://localhost:3000'`; any number works as long as it starts with `http://localhost:`). An example flow and the pitfalls are in "Check without starting the server" in the README. `hono diff` does not work in this template (it says `vite is not installed in this project`, but do not install it again).
