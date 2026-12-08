## Cloudflare database (D1)

- **Use D1 on Cloudflare.**
- **Do not use `db.transaction`.** It does not work on D1.
- **D1 allows at most 100 values per statement.** Going over fails with `D1_ERROR: too many SQL variables` (the same happens in the local test D1). The number of values is the number of columns (columns with a default value are not counted) times the number of rows. Split bulk inserts (`insert().values([...])`) and large `IN` clauses (`inArray`, `where: { id: { in: [...] } }`) into batches that stay within 100 (for the sample notes, with 3 values per row, 33 rows fit and 34 rows fail; `IN` accepts up to 100 values and fails at 101).
- **A deploy (`pnpm deploy:cf`, or `pnpm --filter @app/api run deploy` if you deploy only the server) applies migrations to the deployed D1.**
- **Do not apply a migration that recreates a parent table as generated.** On D1, `DROP TABLE` also deletes the rows of child tables. Rewrite it so that it creates the new table under a different name, copies the data, drops the child tables first, and then renames the new table, and check locally that the rows survive before you deploy (a deploy applies migrations automatically).
- **The D1 used by the server tests is an in-memory D1 that `apps/api/tests/env.ts` starts with `miniflare`.** It does not touch the local D1 (`apps/api/.cloudflare/state`); it applies `apps/api/migrations` and then runs the tests. Keep the `miniflare` version aligned with the one that `@cloudflare/vite-plugin` uses (it is a beta, so write the minimal script passed to the worker in `legacy.serviceWorkerScript`).

## Check without starting the server

The `hono` command (`@hono/cli`) lists the routes of `apps/api` and sends requests to it without starting the server (`pnpm dev`). It checks only the API (it does not look at the web app). Run `pnpm --filter @app/api exec hono …` from the top of the repository. You do not need to pass the entry file `apps/api/src/index.ts`. Requests go through Vite and run the same way as under `pnpm dev` (with the local D1 and the secrets in `apps/api/.dev.vars`).

```bash
pnpm --filter @app/api dev:env
pnpm --filter @app/api db:migrate:local
pnpm --filter @app/api exec hono routes --plain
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

- **There are two preparations.** `dev:env` creates `apps/api/.dev.vars` if it does not exist (without it, any route that touches sign-in returns 500). `db:migrate:local` applies the migrations to the local D1 (`apps/api/.cloudflare/state`, the same one `pnpm dev` uses); run it the first time and after you add a migration. You can run `hono` while `pnpm dev` is running (checked by using the same D1 at the same time).
- **Send a flow in one `hono batch`.** It runs the lines in order in a single start and carries cookies over (the lines after the sign-up run signed in). `save` keeps a value from an answer (use it as `{{id}}`), and `--compact` prints only the lines whose `expect` did not match, plus the total (`summary`). Fix the code until `failed` is 0. `hono request` starts Vite every time, so do not run it many times in a row.
- **A POST to `/api/auth/*` needs an `origin` header.** Add `-H 'origin: http://localhost:3000'` (without it you get `403 Missing or null Origin`). Any number works as long as it starts with `http://localhost:`.
- **Change the email address of the sign-up every time.** The data stays in the local D1, and the same address is refused the second time (the example above puts the time in it). To start from scratch, delete `apps/api/.cloudflare/state` and run `db:migrate:local` again.
- **`hono diff` does not work in this scaffold.** It stops with `vite is not installed in this project`, but vite is installed (do not install it again): the temporary working folder that `hono diff` creates cannot see the `node_modules` at the top of the repository. After a change, check with `pnpm test` and with the `hono batch` above.
- Checked with `@hono/cli` 1.0.0.
