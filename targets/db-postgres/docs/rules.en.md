## Database

- **The database is PostgreSQL (Drizzle + `pg`).** Table definitions are in `apps/api/src/db/schema/`, and the relations between tables are in `apps/api/src/db/relations.ts`. Only `connect` in `apps/api/src/db/index.ts` creates a connection.
- **When you change tables, create a migration** (edit `apps/api/src/db/schema/` → `pnpm db:generate` → read the generated `apps/api/migrations/` and commit it). Locally the next `pnpm dev` applies it, and the deploy command applies it to the deployed database. Run a deploy only when a person asks.
- **When you replace a table (drop the old table and add one under a different name), generate the "drop" and the "add" separately.** If one run contains both, in a shell run by an AI it stops with `missing_hints` (exit code 2) (you may instead answer in the `--hints` form shown in the output and finish in one run).
- **The local database is PGlite** (`pnpm dev` starts it; the data is in `apps/api/.data`; view the contents with `pnpm db:studio` while `pnpm dev` is running).
- **Start the local database and run a command in one place only: `db:run` in `apps/api` (`pnpm --filter @app/api db:run "<command>"`)** (`pnpm dev` goes through it too). PGlite's `db:run` splits the command at spaces and starts it without a shell (quotes and `&&` do not work, and PGlite does not stop when the command ends).
