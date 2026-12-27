### 手元の DB（Docker の PostgreSQL）

このプロジェクトは `--docker-db` で作られています。上の「手元の DB」の PGlite の代わりに、Docker の PostgreSQL（`compose.dev.yaml`、`postgres:19`）が動きます。Docker が要ります。

- `pnpm dev` が、DB のコンテナを起こし（`pnpm --filter @app/api db`）、migration を当ててから、サーバを起こします。`pnpm db:studio` も、DB のコンテナを先に起こします
- データは、名前つきのボリューム `postgres-data` に入ります。`pnpm dev` を止めても、コンテナは動いたままで、データも残ります
- 止めるのは `docker compose --file compose.dev.yaml down` です。中身ごと消すときは、`--volumes` を付けます
- 手元の接続文字列は `postgresql://postgres:postgres@127.0.0.1:54320/postgres` で、`apps/api/drizzle.config.ts` の既定と、`apps/api/package.json` の `db:run` の 2 か所にあります（`docs/rules.md` の `DATABASE_URL` の例〔あれば〕にもあります）。ポートを変えるときは、`compose.dev.yaml` とあわせて 3 か所を直します
- 54320 番が、同じ PC のほかのプロジェクトと重なるときは、どちらかを止めます
- PGlite の依存（`@electric-sql/pglite` と `@electric-sql/pglite-socket`）は、この形では使いませんが、`apps/api/package.json` に残っています。要らなければ消してかまいません
