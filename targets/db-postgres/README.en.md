## Database

The database is PostgreSQL, accessed with [Drizzle](https://orm.drizzle.team/). One library, `pg`, handles the connection, and the code is the same for every deploy target. The connection string (`DATABASE_URL`) decides where it connects, so you can connect to Neon, Supabase, AWS RDS / Aurora, Google Cloud SQL, or a PostgreSQL server you run yourself.

### Local database

`pnpm dev` starts PGlite (a PostgreSQL that runs without installing anything), applies migrations, and then starts the server.

- The data is in `apps/api/.data` (not tracked by git). Deleting this folder resets everything to a clean state
- To look inside, keep `pnpm dev` running and run `pnpm db:studio` in another terminal. [Drizzle Studio](https://orm.drizzle.team/drizzle-studio/overview) starts and prints a message asking you to open `https://local.drizzle.studio`. Open it in a browser to view and edit tables and rows (it connects to port 4983 on your machine; to use another port, run `pnpm db:studio --port <port>`). PGlite runs only while `pnpm dev` is running, so if `pnpm dev` is stopped, the Studio page shows "Drizzle Kit could not reach your database"
- If the Studio page says the browser is blocking "Local network access", follow its instructions to allow it
- To connect with `psql` or a similar tool, keep `pnpm dev` running and connect to `postgresql://postgres:postgres@127.0.0.1:54320/postgres`
- To use your own PostgreSQL, start only the server with `DATABASE_URL='<connection string>' pnpm --filter @app/api dev:app`. `DATABASE_URL='<connection string>' pnpm db:studio` opens that database in Studio
- PGlite is a small implementation that runs in a single process. For features that need extensions, and for load testing, use a real PostgreSQL
- The port is 54320. If it collides with another project on the same computer, change the number in `db` in `apps/api/package.json` and the `54320` in `apps/api/drizzle.config.ts` to the same new value

### Changing tables

1. Edit `apps/api/src/db/schema/`
2. Run `pnpm db:generate`. It creates a migration in `apps/api/migrations/`. Read it and commit it
3. Locally, the next `pnpm dev` applies it automatically. How to apply migrations to the deployed database is described in the section for your deploy target. To apply them by hand, run `DATABASE_URL='<deployed connection string>' pnpm db:migrate`

**When you replace a column** (renaming it, or dropping it and adding another), `pnpm db:generate` asks whether you renamed it or dropped and added one. When it is not connected to a terminal (such as an AI's shell), it does not ask: it prints `missing_hints` and stops with exit code 2 (the prompt in a terminal is not verified). When it stops, pass your answer to `--hints` in the form shown in the output and run it again (`pnpm db:generate --hints '<JSON array>'`). Use the name of the column in the database (for `text('created_by')`, that is `created_by`), and write the schema name as `public`.

- When you renamed it (an example that renames `body` to `content` in `notes`): `--hints '[{"type":"rename","kind":"column","from":["public","notes","body"],"to":["public","notes","content"]}]'`. The migration is `ALTER TABLE "notes" RENAME COLUMN "body" TO "content"`, and the column's contents are kept
- When you dropped and added: `--hints '[{"type":"create","kind":"column","entity":["public","notes","content"]}]'`. The migration uses `ADD COLUMN` and `DROP COLUMN`, and the old column's contents are lost

### Tests

`pnpm test` applies `apps/api/migrations` to an in-memory PGlite (`apps/api/tests/env.ts` starts it) and then runs the tests in `apps/api/tests/`. It connects to the PGlite socket with the same `connect` as the app, so it does not start the server (the OS picks a free port for the socket). It uses neither `DATABASE_URL` nor the local database (`apps/api/.data`), and it does not need Docker.
