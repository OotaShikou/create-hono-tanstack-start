**Database on a Node.js server**: Put a PostgreSQL connection string in `DATABASE_URL`. The server applies migrations on every startup and then starts listening.

- With PGlite, `pnpm start` starts the local database and then starts the server. It uses the same database as `pnpm dev`, so you cannot run both at the same time
- [db-postgres-docker] In a project created with `--docker-db`, `pnpm start` starts the PostgreSQL in Docker (the same container as `pnpm dev`) and then starts the server. Even if you stop `pnpm start`, the container keeps running and the data remains
- To start against a real PostgreSQL, run `DATABASE_URL='<connection string>' pnpm --filter @app/server start:server` (a connection string often contains `&`, so wrap it in `'`)
- An example of running the image: `docker run -p 3000:3000 -e DATABASE_URL='<connection string>' -e BETTER_AUTH_SECRET=<secret> -e BETTER_AUTH_URL=<deployed URL> my-app`

**Run the app and PostgreSQL together**: `compose.yaml` is included. `docker compose up -d --build` starts the app and PostgreSQL, and you can open it at http://localhost:3000.

- The database password (`POSTGRES_PASSWORD`) and `BETTER_AUTH_SECRET` are read from `.env` at the top of the repository (they are added automatically when the project is created). The `.env` that `pnpm dev` creates when `.env` is missing does not include `POSTGRES_PASSWORD`. If you use `docker compose`, add it to `.env`
- The data goes in the named volume `db-data`. `docker compose down -v` deletes it. `POSTGRES_PASSWORD` takes effect only when the volume is first created
- The port is bound so that only this computer can reach it (`127.0.0.1:3000`). To expose it to the internet, set `BETTER_AUTH_URL` in `.env` to the deployed URL, and put a reverse proxy in front
