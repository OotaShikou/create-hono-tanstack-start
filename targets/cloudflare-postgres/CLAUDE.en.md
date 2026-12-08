## Cloudflare database (PostgreSQL)

- **A deploy (`pnpm deploy:cf`, or `pnpm --filter @app/api run deploy --secrets-file .env.deploy` if you deploy only the server) applies migrations to the deployed database.**
- **On Cloudflare, use a Hyperdrive with caching turned off.** With the default, reads return results that are up to 60 seconds old (things you just added do not show up in lists, and sign-out seems not to work). The deploy command (`apps/api/deploy.mjs`) turns it off when it creates the Hyperdrive. For how to turn it off when you recreate it in the dashboard, see "Use on Cloudflare" in the README.
- **Do not put `DATABASE_URL` from `.env.deploy` into the Worker's secrets.** `--secrets-file` turns every value in the file into a Worker secret. `apps/api/deploy.mjs` passes a copy without `DATABASE_URL`, so do not run `cf deploy --secrets-file .env.deploy` directly.

## Check without starting the server

The `hono` command (`@hono/cli`) lists the routes of `apps/api` and sends requests to it without starting the server (`pnpm dev`). It checks only the API (it does not look at the web app). Run `pnpm --filter @app/api exec hono …` from the top of the repository. You do not need to pass the entry file `apps/api/src/index.ts`. Requests go through Vite and run the same way as under `pnpm dev` (they connect to the local database in `DATABASE_URL` and get the secrets in `apps/api/.dev.vars`). Start the local database first (see the first item below).

```bash
export DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54320/postgres
pnpm --filter @app/api dev:env
pnpm --filter @app/api exec drizzle-kit migrate
pnpm --filter @app/api exec hono routes --plain -e pg
pnpm --filter @app/api exec hono request /api/hello --compact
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

- **Start the local database before you run the above.** Run `pnpm --filter @app/api db` in the background (PGlite does not return after you start it; when you are done, stop it by sending `kill` to that `pnpm` process). While `pnpm dev` is running, the database is already up, so do not run this and do not stop it. With `--docker-db`, `db` starts the Docker PostgreSQL and returns (this one is not checked). Do not use `db:run` here (it does not stop after the command ends, and it cannot take `<<EOF` or `&&`).
- **There are three preparations.** `DATABASE_URL` is needed every time you run `hono` (without it, even `/api/hello` stops with `Hyperdrive binding "HYPERDRIVE" must define dev.connectionString for local development.`; if you run the lines in separate shells, put it at the start of each line). `dev:env` creates `apps/api/.dev.vars` if it does not exist (without it, any route that touches sign-in returns 500). Run `drizzle-kit migrate` the first time and after you add a migration.
- **`routes` needs `-e pg`.** `pg` cannot be bundled, and it stops with `Dynamic require of "events" is not supported`. `request` and `batch` go through Vite, so they do not need it.
- **Send a flow in one `hono batch`.** It runs the lines in order in a single start and carries cookies over (the lines after the sign-up run signed in). `save` keeps a value from an answer (use it as `{{id}}`), and `--compact` prints only the lines whose `expect` did not match, plus the total (`summary`). Fix the code until `failed` is 0. `hono request` starts Vite every time, so do not run it many times in a row.
- **A POST to `/api/auth/*` needs an `origin` header.** Add `-H 'origin: http://localhost:3000'` (without it you get `403 Missing or null Origin`). Any number works as long as it starts with `http://localhost:`.
- **Change the email address of the sign-up every time.** The data stays in the local database, and the same address is refused the second time (the example above puts the time in it). To start from scratch, stop the database, delete `apps/api/.data`, start it again, and run `drizzle-kit migrate` again.
- **`hono diff` does not work in this scaffold.** It stops with `vite is not installed in this project`, but vite is installed (do not install it again): the temporary working folder that `hono diff` creates cannot see the `node_modules` at the top of the repository. After a change, check with `pnpm test` and with the `hono batch` above.
- Checked with `@hono/cli` 1.0.0 (PGlite).
