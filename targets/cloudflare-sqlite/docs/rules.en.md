## Cloudflare database (D1)

- **Use D1 on Cloudflare.** `db.transaction` does not work on D1, so do not use it.
- **D1 allows at most 100 values per statement** (going over fails with `D1_ERROR: too many SQL variables`). The number of values is the number of columns (columns with a default value are not counted) times the number of rows. Split bulk inserts (`insert().values([...])`) and large `IN` clauses (`inArray`, `where: { id: { in: [...] } }`) into batches that stay within 100 (the sample notes have 3 values per row, so up to 33 rows).
- **A deploy (`pnpm deploy:cf`, or `pnpm --filter @app/api run deploy` if you deploy only the server) applies migrations to the deployed D1.**
- **Do not apply a migration that recreates a parent table as generated.** On D1, `DROP TABLE` also deletes the rows of child tables. Rewrite it so that it creates the new table under a different name, copies the data, drops the child tables first, and then renames the new table, and check locally that the rows survive before you deploy (a deploy applies migrations automatically).

## Check without starting the server

Check the API without starting the server, with the `hono` command (`@hono/cli`) (from the top of the repository; it uses the same local D1 and `apps/api/.dev.vars` as `pnpm dev`).

```bash
pnpm --filter @app/api dev:env && pnpm --filter @app/api db:migrate:local
pnpm --filter @app/api exec hono routes --plain
pnpm --filter @app/api exec hono request /api/health --compact
```

Send a signed-in flow in one `hono batch` (it carries cookies over; a POST to `/api/auth/*` needs `-H 'origin: http://localhost:3000'`; any number works as long as it starts with `http://localhost:`). An example flow and the pitfalls are in "Check without starting the server" in the README. `hono diff` does not work in this template (it says `vite is not installed in this project`, but do not install it again).
