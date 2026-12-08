## Cloudflare database (D1)

Cloudflare uses D1.

### Local database

`pnpm dev` applies migrations to the local D1 and then starts the server.

- The data goes in `apps/api/.cloudflare/state` (not tracked by git). Deleting this folder resets everything to a clean state
- To look inside, run `pnpm db:studio`. [Drizzle Studio](https://orm.drizzle.team/drizzle-studio/overview) starts and prints a message asking you to open `https://local.drizzle.studio`. Open it in a browser to view and edit tables and rows (it connects to port 4983 on your machine; to use another port, run `pnpm db:studio --port <port>`). It applies migrations first, so it works even when `pnpm dev` is stopped
- If the Studio page says the browser is blocking "Local network access", follow its instructions to allow it
- You can also view the data by keeping `pnpm dev` running and opening http://localhost:8787/cdn-cgi/local/explorer (8787 is the `API_PORT` number)
- To read the local D1 with `sqlite3`, copy it first. The D1 file is the `.sqlite` file in `apps/api/.cloudflare/state/v3/d1/miniflare-D1DatabaseObject/` that is not `metadata.sqlite`, and it is a WAL-mode SQLite database. Opening it directly with `sqlite3 -readonly` fails with `unable to open database file`, and opening it without `-readonly` creates `-shm` and `-wal` files in the original folder. While `pnpm dev` is running, new writes are in the `-wal` file, so if you copy only the `.sqlite` file, you cannot read new rows, such as accounts created later. Copy the `-wal` and `-shm` files along with it to another location, and open the copy without `-readonly` (`-readonly` does not work on the copy either)

### Apply migrations to D1

After you change tables, migrations are applied locally by the next `pnpm dev` or by `pnpm db:migrate:local`. `pnpm deploy:cf` applies them to the deployed D1 (`pnpm --filter @app/api run deploy` if you deploy only the server).

### Tests

`pnpm test` applies migrations to an in-memory D1 (`apps/api/tests/env.ts` starts it with `miniflare`) and then runs the tests in `apps/api/tests/`. It does not touch the local D1 (`apps/api/.cloudflare/state`). The `miniflare` version is aligned with the one that `@cloudflare/vite-plugin` uses.

### Use on Cloudflare

The D1 in `apps/api/cloudflare.config.ts` has no ID written in it. `pnpm deploy:cf` (the server part is `apps/api/deploy.mjs`) looks for a D1 database with the same name, creates one if there is none, applies migrations, and then deploys the server. When you deploy, `cf` binds the D1 database with the same name. All you do is sign in and run `pnpm deploy:cf`.

Things to know:

- D1 does not support `db.transaction`
- The D1 name is written only as the `name` of the D1 in `apps/api/cloudflare.config.ts`, and `apps/api/deploy.mjs` reads it from there. If you change the name, a new D1 database with the new name is created (the old one stays as it is)
- If a D1 database with the same name already exists in this account, even one made for something else, the deploy binds to it and applies migrations to it. Before the first deploy, check that the name does not collide with an existing one by running `pnpm --filter @app/api exec cf d1 list`
- The local D1 ID (`00000000-0000-4000-8000-000000000000`) is written with the same value in two places: `apps/api/cloudflare.config.ts` and `db:migrate:local` in `apps/api/package.json`. This is because the `cf` migration command accepts only an ID of this form. It is used only in development, not in deployment
- A migration that recreates a parent table can delete rows in child tables on D1 (because `DROP TABLE` also deletes the child rows). Migrations are applied automatically at deploy time, so check locally that the rows survive before you deploy

### Use the database in a scheduled job (cron)

A `scheduled` call does not go through the Hono app, so create the D1 database from `env` the same way `fetch` does (`apps/api/src/worker.ts`).

```ts
export default {
  fetch: (request: Request, env: WorkerEnv, ctx: ExecutionContext) =>
    app.fetch(request, { ...env, db: drizzle(env.DB, { relations }), CLIENT_IP_HEADER }, ctx),
  scheduled: async (controller: ScheduledController, env: WorkerEnv) => {
    const db = drizzle(env.DB, { relations })
    console.log(controller.cron, controller.scheduledTime, await db.query.notes.findMany())
  },
}
```
