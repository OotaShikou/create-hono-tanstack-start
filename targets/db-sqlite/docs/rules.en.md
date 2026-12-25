## Database

- **The database is SQLite (Drizzle).** Table definitions are in `apps/api/src/db/schema/`, and the relations between tables are in `apps/api/src/db/relations.ts`.
- **When you change tables, create a migration** (edit `apps/api/src/db/schema/` → `pnpm db:generate` → read the generated `apps/api/migrations/` and commit it). Locally the next `pnpm dev` applies it, and the deploy command applies it to the deployed database. Run a deploy only when a person asks.
- **When you replace a table (drop the old table and add one under a different name), generate the "drop" and the "add" separately.** If one run contains both, in a shell run by an AI it stops with `missing_hints` (exit code 2) (you may instead answer in the `--hints` form shown in the output and finish in one run).
- **View the contents of the local database with `pnpm db:studio` (Drizzle Studio).**
