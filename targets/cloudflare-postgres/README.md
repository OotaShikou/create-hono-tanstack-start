## Cloudflare の DB（PostgreSQL）

表を変えたあと、公開先の DB には、`pnpm deploy:cf` が migration を当てます（サーバだけなら `pnpm --filter @app/api run deploy --secrets-file .env.deploy`）。

### Cloudflare で使う

Workers から PostgreSQL へは、Cloudflare の [Hyperdrive](https://developers.cloudflare.com/hyperdrive/) を通します（接続を使い回して速くする仕組みです）。

1. PostgreSQL を用意して、接続文字列を `apps/api/.env.deploy` の `DATABASE_URL=` に書きます（git には入りません）
2. ログインして、`pnpm deploy:cf` を流します

`pnpm deploy:cf`（サーバの分は `apps/api/deploy.mjs`）は、サーバを公開する前に、次のことをします。

1. `DATABASE_URL` の DB に、migration を当てます
2. 名前（`my-app`）が同じ Hyperdrive を探します。無ければ、`DATABASE_URL` を、ホスト・DB の名前・利用者・パスワードに分けて作り、キャッシュを切ります
3. Hyperdrive の ID をサーバに渡して公開します（`cloudflare.config.ts` には、ID を書きません）

知っておくこと:

- **Hyperdrive のキャッシュは切ります。** 既定では読み取りの結果を 60 秒覚えるので、足したものが一覧に出ない・ログアウトしたのに入ったままに見える、ということが起きます（手元では起きません）。公開のコマンドが、作るときに切ります。ダッシュボードで作り直したときは、**Storage & Databases** → **Hyperdrive** の設定で **Caching** を切ります
- 接続文字列には `&` が入ることが多いので、シェルのコマンドに書くときは `'` で囲みます（`.env.deploy` に書くときは、囲まずにそのまま書きます）
- 接続をまとめる入口と直接の入口がある DB（Neon は、ホスト名に `-pooler` が付くほうがまとめる入口）では、`DATABASE_URL` には直接の入口を書きます。Hyperdrive に渡るのも、その入口です。接続をまとめるのは Hyperdrive がします
- 名前が同じ Hyperdrive がもうあるときは、`DATABASE_URL` を変えても、作り直しません。接続先を変えるときは、`pnpm --filter @app/api exec cf hyperdrive list` で ID を調べ、`pnpm --filter @app/api exec cf hyperdrive delete <ID>` で消してから、`pnpm deploy:cf` をもう一度流します。Hyperdrive の名前は、`apps/api/deploy.mjs` の `HYPERDRIVE_NAME` です。ほかのプロジェクトのものと名前が重なっていないか、はじめの公開の前に `pnpm --filter @app/api exec cf hyperdrive list` で確かめます
- `.env.deploy` の `DATABASE_URL` は、Worker の秘密には入りません。`--secrets-file` で渡すと、ファイルにある値が全部 Worker の秘密になってしまうので、`apps/api/deploy.mjs` が `DATABASE_URL` を除いたコピーを渡します。サーバの Worker が使うのは、Hyperdrive の接続だけです
- Neon の既定の接続文字列にある `sslmode=require` は、`pg` が「`verify-full` と同じ扱いにする」という警告を出しますが、動きます。TLS の要る DB は、接続文字列に `?sslmode=verify-full` を付けます
- Workers の中では、リクエストごとに接続を作り、応答のあとで閉じます（`apps/api/src/worker.ts`）。DB に触らないリクエストは、接続を作りません
- 手元の開発のときだけ、`pg` の通信に Node.js のソケット（`node:net`）を使います。PGlite は、細切れに届く通信が同時に重なると取り違えるためです。公開したものは、Cloudflare の標準の経路のままです

### 定期実行（cron）の中で DB を使う

`scheduled` には Hono のアプリが通らないので、PostgreSQL は、`fetch` と同じに、`env.HYPERDRIVE.connectionString` から `connect` で作り、終わりに `ctx.waitUntil(db.$client.end())` で閉じます（`apps/api/src/worker.ts` の `fetch` が見本です）。
