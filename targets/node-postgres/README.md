**Node.js のサーバでの DB**: `DATABASE_URL` に PostgreSQL の接続文字列を入れます。サーバは、起動のたびに migration を当ててから待ち受けます。

- PGlite のとき、`pnpm start` は、手元の DB を起こしてからサーバを起こします。`pnpm dev` と同じ DB を使うので、同時には動かせません
- [db-postgres-docker] `--docker-db` で作ったときは、`pnpm start` は、Docker の PostgreSQL（`pnpm dev` と同じコンテナ）を起こしてから、サーバを起こします。`pnpm start` を止めても、コンテナは動いたままで、データも残ります
- 本物の PostgreSQL に向けて起こすときは、`DATABASE_URL='<接続文字列>' pnpm --filter @app/server start:server`（接続文字列には `&` が入ることが多いので、`'` で囲みます）
- イメージを動かす例: `docker run -p 3000:3000 -e DATABASE_URL='<接続文字列>' -e BETTER_AUTH_SECRET=<秘密の値> -e BETTER_AUTH_URL=<公開した URL> my-app`

**アプリと PostgreSQL をまとめて動かす**: `compose.yaml` が入っています。`docker compose up -d --build` で、アプリと PostgreSQL が起き、http://localhost:3000 で開けます。

- DB のパスワード（`POSTGRES_PASSWORD`）と `BETTER_AUTH_SECRET` は、リポジトリの一番上の `.env` から読みます（作るときに自動で入っています）。`.env` が無いときに `pnpm dev` が作る `.env` には、`POSTGRES_PASSWORD` は入りません。`docker compose` を使うなら、`.env` に足します
- データは、名前つきのボリューム `db-data` に入ります。`docker compose down -v` で消えます。`POSTGRES_PASSWORD` は、ボリュームを最初に作るときにだけ効きます
- ポートは、この PC からだけ届く形（`127.0.0.1:3000`）にしてあります。外に出すときは、`.env` の `BETTER_AUTH_URL` を公開する URL にして、手前にリバースプロキシを置きます
