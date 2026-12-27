### Local database (PostgreSQL in Docker)

This project was created with `--docker-db`. Instead of the PGlite described in "Local database" above, a PostgreSQL in Docker (`compose.dev.yaml`, `postgres:19`) runs. Docker is required.

- `pnpm dev` starts the database container (`pnpm --filter @app/api db`), applies migrations, and then starts the server. `pnpm db:studio` also starts the database container first
- The data is in the named volume `postgres-data`. Even if you stop `pnpm dev`, the container keeps running and the data remains
- To stop it, run `docker compose --file compose.dev.yaml down`. To delete the contents too, add `--volumes`
- The local connection string is `postgresql://postgres:postgres@127.0.0.1:54320/postgres`, in two places: the default in `apps/api/drizzle.config.ts` and `db:run` in `apps/api/package.json` (the `DATABASE_URL` example in `docs/rules.md`, if there is one, has it too). When you change the port, edit those two places and `compose.dev.yaml`, three in all
- If port 54320 collides with another project on the same computer, stop one of them
- The PGlite dependencies (`@electric-sql/pglite` and `@electric-sql/pglite-socket`) are not used in this setup, but they remain in `apps/api/package.json`. You can delete them if you do not need them
