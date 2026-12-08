## Database

The database is SQLite, accessed with [Drizzle](https://orm.drizzle.team/).

### Changing tables

1. Edit `apps/api/src/db/schema/`
2. Run `pnpm db:generate`. It creates a migration in `apps/api/migrations/`. Read it and commit it
3. How to apply migrations to the local and deployed databases is described in the section for your deploy target

**When you replace a column** (renaming it, or dropping it and adding another), `pnpm db:generate` asks whether you renamed it or dropped and added one. When it is not connected to a terminal (such as an AI's shell), it does not ask: it prints `missing_hints` and stops with exit code 2 (the prompt in a terminal is not verified). When it stops, pass your answer in the form shown in the output to `--hints` and run it again (`pnpm db:generate --hints '<JSON array>'`). Use the name of the column in the database (for `text('created_by')`, that is `created_by`), and write the schema name as `public`.

- When you renamed it (an example that renames `body` to `content` in `notes`): `--hints '[{"type":"rename","kind":"column","from":["public","notes","body"],"to":["public","notes","content"]}]'`. The migration is `ALTER TABLE notes RENAME COLUMN body TO content`, and the column's contents are kept
- When you dropped and added: `--hints '[{"type":"create","kind":"column","entity":["public","notes","content"]}]'`. The migration uses `ADD` and `DROP COLUMN`, and the old column's contents are lost

**When you add a `NOT NULL` column to a table that has rows**, edit the SQL of the migration that `pnpm db:generate` produced and add a `DEFAULT` by hand (`ALTER TABLE notes ADD priority text NOT NULL DEFAULT 'normal';`). As generated, SQLite fails with `Cannot add a NOT NULL column with default value NULL`. Put the `DEFAULT` only in the migration SQL, not in `apps/api/src/db/schema/` (if it were in the schema, the types would pass even when you forget to pass a value). Even if you fix only the SQL, running `pnpm db:generate` again says "No schema changes".
