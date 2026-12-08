## Database

- **The database is SQLite (Drizzle).** Table definitions are in `apps/api/src/db/schema/`, and the relations between tables are in `apps/api/src/db/relations.ts`.
- **When you change tables, create a migration.** Edit `apps/api/src/db/schema/`, run `pnpm db:generate`, then read the generated `apps/api/migrations/` and commit it. Locally, the next `pnpm dev` applies it. The deploy command applies migrations to the deployed database (see the section for your deploy target). Run a deploy only when a person asks.
- **When you replace a table (drop the old table and add one under a different name), generate the "drop" and the "add" separately.** If one generate contains both, `drizzle-kit` asks whether you created a table or renamed one. In a shell run by an AI, it does not ask: it prints `missing_hints` and stops with exit code 2. Drop the old table and run `pnpm db:generate`, then add the new table and run `pnpm db:generate` (or answer in the `--hints` form shown in the output and finish in one run).
- **View the contents of the local database with `pnpm db:studio` (Drizzle Studio).**
