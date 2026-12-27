## Cloudflare database (D1)

Cloudflare uses D1.

### Local database

`pnpm dev` applies migrations to the local D1 and then starts the server.

- The data goes in `apps/api/.cloudflare/state` (not tracked by git). Deleting this folder resets everything to a clean state
- To look inside, run `pnpm db:studio`. [Drizzle Studio](https://orm.drizzle.team/drizzle-studio/overview) starts, and when you open `https://local.drizzle.studio` from its message in a browser, you can view and edit tables and rows (it connects to port 4983 on your machine; to use another port, run `pnpm db:studio --port <port>`). It applies migrations first, so it works even when `pnpm dev` is stopped. If the page says the browser is blocking "Local network access", follow its instructions to allow it
- You can also view the data by keeping `pnpm dev` running and opening http://localhost:<the API_PORT number>/cdn-cgi/local/explorer
- To read it with `sqlite3`, copy the `.sqlite` file in `apps/api/.cloudflare/state/v3/d1/miniflare-D1DatabaseObject/` that is not `metadata.sqlite` (a WAL-mode SQLite database) together with its `-wal` and `-shm` files to another location, and open the copy without `-readonly` (opened directly, it fails with `unable to open database file` under `-readonly`, and without it creates `-shm` and `-wal` in the original folder; while `pnpm dev` is running, new writes are in `-wal`)

### Apply migrations to D1

After you change tables, migrations are applied locally by the next `pnpm dev` or by `pnpm db:migrate:local`. `pnpm deploy:cf` applies them to the deployed D1 (`pnpm --filter @app/api run deploy` if you deploy only the server).

### Use on Cloudflare

The D1 in `apps/api/cloudflare.config.ts` has no ID written in it. `pnpm deploy:cf` (the server part is `apps/api/deploy.mjs`) looks for a D1 database with the same name, creates one if there is none, applies migrations, and then deploys the server. When you deploy, `cf` binds the D1 database with the same name. All you do is sign in and run `pnpm deploy:cf`.

Things to know:

- D1 does not support `db.transaction`
- The D1 name is written only as the `name` of the D1 in `apps/api/cloudflare.config.ts`, and `apps/api/deploy.mjs` reads it from there. If you change the name, a new D1 database with the new name is created (the old one stays as it is)
- If a D1 database with the same name already exists in this account, even one made for something else, the deploy binds to it and applies migrations to it. Before the first deploy, check that the name does not collide with an existing one by running `pnpm --filter @app/api exec cf d1 list`
- The local D1 ID (`00000000-0000-4000-8000-000000000000`) is written with the same value in two places: `apps/api/cloudflare.config.ts` and `db:migrate:local` in `apps/api/package.json` (because the `cf` migration command accepts only an ID of this form). It is used only in development, not in deployment
- A migration that recreates a parent table can delete rows in child tables on D1 (because `DROP TABLE` also deletes the child rows). Migrations are applied automatically at deploy time, so check locally that the rows survive before you deploy

## Check without starting the server

This continues the section of the same name in `docs/rules.md`. Requests from the `hono` command (`@hono/cli`) go through Vite and run the same way as under `pnpm dev` (with the local D1 and the secrets in `apps/api/.dev.vars`) (you do not need to pass the entry file `apps/api/src/index.ts`).

- Without `apps/api/.dev.vars` (which `dev:env` creates), any route that touches sign-in returns 500. `db:migrate:local` applies the migrations to the local D1 (`apps/api/.cloudflare/state`, the same one `pnpm dev` uses) (the first time and after you add a migration; you can run it while `pnpm dev` is running)
- `hono diff` does not work because the temporary working folder it creates cannot see the `node_modules` at the top of the repository (vite is installed). After a change, check with the `hono batch` below

Send a signed-in flow (sign up → add a note → list → delete → sign out) in one `hono batch`: it runs the lines in order and carries cookies over (the lines after the sign-up run signed in). The port in `-H 'origin: …'` can be any number as long as the URL starts with `http://localhost:`.

```bash
pnpm --filter @app/api exec hono batch --compact -H 'origin: http://localhost:3000' - <<EOF
{"method":"POST","path":"/api/auth/sign-up/email","body":{"name":"t","email":"t$(date +%s)@example.com","password":"password-1234"},"expect":{"status":200}}
{"path":"/api/notes","expect":{"status":200,"body":{"notes":[]}}}
{"method":"POST","path":"/api/notes","body":{"body":"first note"},"expect":{"status":201,"body":{"note":{"body":"first note"}}},"save":{"id":".note.id"}}
{"path":"/api/notes","expect":{"status":200}}
{"method":"DELETE","path":"/api/notes/{{id}}","expect":{"status":204}}
{"method":"POST","path":"/api/auth/sign-out","body":{},"expect":{"status":200}}
{"path":"/api/notes","expect":{"status":401}}
EOF
```

- `save` keeps a value from an answer (use it as `{{id}}`), and `--compact` prints only the lines whose `expect` did not match, plus the total (`summary`). Fix the code until `failed` is 0. `hono request` starts Vite every time, so do not run it many times in a row
- A POST to `/api/auth/*` without an `origin` header gets `403 Missing or null Origin` (any number works as long as it starts with `http://localhost:`)
- Change the email address of the sign-up every time (the data stays in the local D1, and the same address is refused the second time; the example above puts the time in it). To start from scratch, delete `apps/api/.cloudflare/state` and run `db:migrate:local` again
