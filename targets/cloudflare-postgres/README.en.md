## Cloudflare database (PostgreSQL)

After you change tables, `pnpm deploy:cf` applies migrations to the deployed database (`pnpm --filter @app/api run deploy --secrets-file .env.deploy` if you deploy only the server).

### Use on Cloudflare

Workers reach PostgreSQL through Cloudflare [Hyperdrive](https://developers.cloudflare.com/hyperdrive/) (a mechanism that reuses connections to make them faster).

1. Set up a PostgreSQL database, and write its connection string after `DATABASE_URL=` in `apps/api/.env.deploy` (it is not tracked by git)
2. Sign in, then run `pnpm deploy:cf`

Before deploying the server, `pnpm deploy:cf` (the server part is `apps/api/deploy.mjs`) does the following.

1. Applies migrations to the database in `DATABASE_URL`
2. Looks for a Hyperdrive with the same name (`my-app`). If there is none, it creates one by splitting `DATABASE_URL` into the host, database name, user, and password, and turns caching off
3. Deploys the server, passing it the Hyperdrive ID (the ID is not written in `cloudflare.config.ts`)

Things to know:

- **Hyperdrive caching is turned off.** By default, it remembers read results for 60 seconds, so things you just added do not show up in lists, and you may still appear to be signed in after signing out (this does not happen locally). The deploy command turns it off when it creates the Hyperdrive. If you recreate it in the dashboard, turn off **Caching** in the **Storage & Databases** > **Hyperdrive** settings
- A connection string often contains `&`, so wrap it in `'` when you write it in a shell command (when you write it in `.env.deploy`, write it as it is, without quotes)
- For a database that has both a pooled endpoint and a direct endpoint (on Neon, the one with `-pooler` in the host name is the pooled endpoint), write the direct endpoint in `DATABASE_URL`. That is also the endpoint that is passed to Hyperdrive. Hyperdrive does the connection pooling
- If a Hyperdrive with the same name already exists, it is not recreated even if you change `DATABASE_URL`. To change where it connects, find the ID with `pnpm --filter @app/api exec cf hyperdrive list`, delete it with `pnpm --filter @app/api exec cf hyperdrive delete <ID>`, and then run `pnpm deploy:cf` again. The Hyperdrive name is `HYPERDRIVE_NAME` in `apps/api/deploy.mjs`. Before the first deploy, check that the name does not collide with one from another project by running `pnpm --filter @app/api exec cf hyperdrive list`
- `DATABASE_URL` in `.env.deploy` does not go into the Worker's secrets. If you pass `--secrets-file`, every value in the file becomes a Worker secret, so `apps/api/deploy.mjs` passes a copy without `DATABASE_URL`. The server's Worker uses only the Hyperdrive connection
- The `sslmode=require` in Neon's default connection string makes `pg` print a warning that it will be treated the same as `verify-full`, but it works. For a database that requires TLS, add `?sslmode=verify-full` to the connection string
- Inside Workers, a connection is created for each request and closed after the response (`apps/api/src/worker.ts`). A request that does not touch the database does not create a connection
- Only in local development, `pg` communication uses a Node.js socket (`node:net`). This is because PGlite can mix up traffic when data that arrives in small pieces overlaps at the same time. What you deploy uses Cloudflare's standard path as it is

### Use the database in a scheduled job (cron)

A `scheduled` call does not go through the Hono app, so create the PostgreSQL connection with `connect` from `env.HYPERDRIVE.connectionString`, the same way `fetch` does, and close it at the end with `ctx.waitUntil(db.$client.end())` (the `fetch` in `apps/api/src/worker.ts` is the sample).
