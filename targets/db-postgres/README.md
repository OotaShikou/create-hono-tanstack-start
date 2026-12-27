## DB

DB は PostgreSQL で、[Drizzle](https://orm.drizzle.team/) で読み書きします。つなぐ部品は `pg` の 1 つで、どの公開先でも同じコードです。つなぎ先は接続文字列（`DATABASE_URL`）で決まるので、Neon・Supabase・AWS の RDS / Aurora・Google Cloud SQL・自分で立てた PostgreSQL のどれにもつなげます。

[db-postgres-pglite] ### 手元の DB

[db-postgres-pglite] `pnpm dev` が、PGlite（何も入れずに動く PostgreSQL）を起こし、migration を当ててから、サーバを起こします。

- [db-postgres-pglite] データは `apps/api/.data` に入ります（git には入りません）。このフォルダを消すと、まっさらに戻ります
- [db-postgres-pglite] 中を見たいときは、`pnpm dev` を動かしたまま、別のターミナルで `pnpm db:studio` を流し、案内に出る `https://local.drizzle.studio` をブラウザで開きます（[Drizzle Studio](https://orm.drizzle.team/drizzle-studio/overview)。手元の 4983 番につなぎ、別の番号は `--port <番号>`）。`pnpm dev` を止めていると、PGlite が居ないので「Drizzle Kit could not reach your database」と出ます。「ローカルネットワークへのアクセス」が止められていると出たときは、その案内に従って許可します
- [db-postgres-pglite] `psql` などでつなぐなら、`pnpm dev` を動かしたまま、`postgresql://postgres:postgres@127.0.0.1:54320/postgres` につなぎます
- [db-postgres-pglite] 自分の PostgreSQL を使うときは、`DATABASE_URL='<接続文字列>' pnpm --filter @app/api dev:app` でサーバだけを起こします。`DATABASE_URL='<接続文字列>' pnpm db:studio` なら、その DB を Studio で開きます
- [db-postgres-pglite] PGlite は 1 つのプロセスで動く小さな実装です。拡張の要る機能や、負荷をかける確かめには、本物の PostgreSQL を使ってください
- [db-postgres-pglite] ポートは 54320 です。`WEB_PORT`・`API_PORT` と違って、`limits.ts` からは読まず、番号は次の所に書いてあります: `apps/api/package.json` の `db`（`--port=54320`）・`apps/api/drizzle.config.ts` の既定の接続先・上の `psql` の例・`docs/rules.md` の `DATABASE_URL` の例（あれば）。同じ PC でほかのプロジェクトと重なるときは、DB を動かす 2 か所（`package.json` と `drizzle.config.ts`）を、同じ空き番号に変えます（`psql` と `docs/rules.md` の例は、写して流すときに合わせます）

### 表を変えたとき

1. `apps/api/src/db/schema/` を直します
2. `pnpm db:generate` で、`apps/api/migrations/` に migration ができます。中身を読んで、コミットします
3. 手元は、次の `pnpm dev` で自動で当たります。公開先の DB に当てる方法は、公開先の節に書いてあります。手で当てるなら、`DATABASE_URL='<公開先の接続文字列>' pnpm db:migrate` です

**列を置き換える**（名前を変える・消して足す）と、`pnpm db:generate` は、名前を変えたのか、消して足したのかを聞きます。端末につながっていない（AI のシェルなど）と、聞かずに `missing_hints` と出て、終了コード 2 で止まります（端末での聞かれ方は、確かめていません）。止まったときは、出力にある形で答えを `--hints` に渡して、流し直します（`pnpm db:generate --hints '<JSON の配列>'`）。名前は、DB の列の名前（`text('created_by')` なら `created_by`）で、スキーマ名は `public` と書きます。

- 名前を変えたとき（`notes` の `body` を `content` にする例）: `--hints '[{"type":"rename","kind":"column","from":["public","notes","body"],"to":["public","notes","content"]}]'`。migration は `ALTER TABLE "notes" RENAME COLUMN "body" TO "content"` で、列の中身は残ります
- 消して足したとき: `--hints '[{"type":"create","kind":"column","entity":["public","notes","content"]}]'`。migration は `ADD COLUMN` と `DROP COLUMN` で、古い列の中身は消えます
