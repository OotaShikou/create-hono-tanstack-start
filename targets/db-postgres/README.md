## DB

DB は PostgreSQL で、[Drizzle](https://orm.drizzle.team/) で読み書きします。つなぐ部品は `pg` の 1 つで、どの公開先でも同じコードです。つなぎ先は接続文字列（`DATABASE_URL`）で決まるので、Neon・Supabase・AWS の RDS / Aurora・Google Cloud SQL・自分で立てた PostgreSQL のどれにもつなげます。

### 手元の DB

`pnpm dev` が、PGlite（何も入れずに動く PostgreSQL）を起こし、migration を当ててから、サーバを起こします。

- データは `apps/api/.data` に入ります（git には入りません）。このフォルダを消すと、まっさらに戻ります
- 中を見たいときは、`pnpm dev` を動かしたまま、別のターミナルで `pnpm db:studio` を流します。[Drizzle Studio](https://orm.drizzle.team/drizzle-studio/overview) が起き、`https://local.drizzle.studio` を開くよう案内が出るので、ブラウザで開くと、表と行を見たり直したりできます（手元の 4983 番につなぎます。別の番号にするなら `pnpm db:studio --port <番号>`）。PGlite は `pnpm dev` が動いている間だけ生きているので、止めていると、Studio の画面に「Drizzle Kit could not reach your database」と出ます
- ブラウザに「ローカルネットワークへのアクセス」が止められていると Studio の画面に出たときは、その案内に従って許可します
- `psql` などでつなぐなら、`pnpm dev` を動かしたまま、`postgresql://postgres:postgres@127.0.0.1:54320/postgres` につなぎます
- 自分の PostgreSQL を使うときは、`DATABASE_URL='<接続文字列>' pnpm --filter @app/api dev:app` でサーバだけを起こします。`DATABASE_URL='<接続文字列>' pnpm db:studio` なら、その DB を Studio で開きます
- PGlite は 1 つのプロセスで動く小さな実装です。拡張の要る機能や、負荷をかける確かめには、本物の PostgreSQL を使ってください
- ポートは 54320 です。同じ PC でほかのプロジェクトと重なるときは、`apps/api/package.json` の `db` の番号と、`apps/api/drizzle.config.ts` の `54320` を、同じ値に変えます

### 表を変えたとき

1. `apps/api/src/db/schema/` を直します
2. `pnpm db:generate` で、`apps/api/migrations/` に migration ができます。中身を読んで、コミットします
3. 手元は、次の `pnpm dev` で自動で当たります。公開先の DB に当てる方法は、公開先の節に書いてあります。手で当てるなら、`DATABASE_URL='<公開先の接続文字列>' pnpm db:migrate` です

**列を置き換える**（名前を変える・消して足す）と、`pnpm db:generate` は、名前を変えたのか、消して足したのかを聞きます。端末につながっていない（AI のシェルなど）と、聞かずに `missing_hints` と出て、終了コード 2 で止まります（端末での聞かれ方は、確かめていません）。止まったときは、出力にある形で答えを `--hints` に渡して、流し直します（`pnpm db:generate --hints '<JSON の配列>'`）。名前は、DB の列の名前（`text('created_by')` なら `created_by`）で、スキーマ名は `public` と書きます。

- 名前を変えたとき（`notes` の `body` を `content` にする例）: `--hints '[{"type":"rename","kind":"column","from":["public","notes","body"],"to":["public","notes","content"]}]'`。migration は `ALTER TABLE "notes" RENAME COLUMN "body" TO "content"` で、列の中身は残ります
- 消して足したとき: `--hints '[{"type":"create","kind":"column","entity":["public","notes","content"]}]'`。migration は `ADD COLUMN` と `DROP COLUMN` で、古い列の中身は消えます

### テスト

`pnpm test` は、メモリ上の PGlite（`apps/api/tests/env.ts` が起こします）に、`apps/api/migrations` を当ててから、`apps/api/tests/` のテストを流します。アプリと同じ `connect` で PGlite のソケットにつなぐので、サーバは起こしません（ポートは、OS が空いているものを選びます）。`DATABASE_URL` も手元の DB（`apps/api/.data`）も使わず、Docker も要りません。
