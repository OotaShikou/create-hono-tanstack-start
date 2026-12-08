## Cloudflare database (PostgreSQL)

- **A deploy (`pnpm deploy:cf`, or `pnpm --filter @app/api run deploy --secrets-file .env.deploy` if you deploy only the server) applies migrations to the deployed database.**
- **On Cloudflare, use a Hyperdrive with caching turned off.** With the default, reads return results that are up to 60 seconds old (things you just added do not show up in lists, and sign-out seems not to work). The deploy command (`apps/api/deploy.mjs`) turns it off when it creates the Hyperdrive. For how to turn it off when you recreate it in the dashboard, see "Use on Cloudflare" in the README.
- **Do not put `DATABASE_URL` from `.env.deploy` into the Worker's secrets.** `--secrets-file` turns every value in the file into a Worker secret. `apps/api/deploy.mjs` passes a copy without `DATABASE_URL`, so do not run `cf deploy --secrets-file .env.deploy` directly.
