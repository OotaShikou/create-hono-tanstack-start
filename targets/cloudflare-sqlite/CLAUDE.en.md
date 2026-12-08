## Cloudflare database (D1)

- **Use D1 on Cloudflare.**
- **Do not use `db.transaction`.** It does not work on D1.
- **D1 allows at most 100 values per statement.** Going over fails with `D1_ERROR: too many SQL variables` (the same happens in the local test D1). The number of values is the number of columns (columns with a default value are not counted) times the number of rows. Split bulk inserts (`insert().values([...])`) and large `IN` clauses (`inArray`, `where: { id: { in: [...] } }`) into batches that stay within 100 (for the sample notes, with 3 values per row, 33 rows fit and 34 rows fail; `IN` accepts up to 100 values and fails at 101).
- **A deploy (`pnpm deploy:cf`, or `pnpm --filter @app/api run deploy` if you deploy only the server) applies migrations to the deployed D1.**
- **Do not apply a migration that recreates a parent table as generated.** On D1, `DROP TABLE` also deletes the rows of child tables. Rewrite it so that it creates the new table under a different name, copies the data, drops the child tables first, and then renames the new table, and check locally that the rows survive before you deploy (a deploy applies migrations automatically).
- **The D1 used by the server tests is an in-memory D1 that `apps/api/tests/env.ts` starts with `miniflare`.** It does not touch the local D1 (`apps/api/.cloudflare/state`); it applies `apps/api/migrations` and then runs the tests. Keep the `miniflare` version aligned with the one that `@cloudflare/vite-plugin` uses (it is a beta, so write the minimal script passed to the worker in `legacy.serviceWorkerScript`).
