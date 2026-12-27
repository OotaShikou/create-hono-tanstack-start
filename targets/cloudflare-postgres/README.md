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
- 接続文字列には `&` が入ることが多いので、シェルのコマンドに書くときは `'` で囲みます（`.env.deploy` には、囲まずにそのまま書きます）
- 接続をまとめる入口と直接の入口がある DB（Neon は、ホスト名に `-pooler` が付くほうがまとめる入口）では、`DATABASE_URL` には直接の入口を書きます（Hyperdrive に渡るのも、その入口です）。接続をまとめるのは Hyperdrive がします
- 名前が同じ Hyperdrive がもうあるときは、`DATABASE_URL` を変えても、作り直しません。接続先を変えるときは、`pnpm --filter @app/api exec cf hyperdrive list` で ID を調べ、`pnpm --filter @app/api exec cf hyperdrive delete <ID>` で消してから、`pnpm deploy:cf` をもう一度流します。名前は `apps/api/deploy.mjs` の `HYPERDRIVE_NAME` で、ほかのプロジェクトと重なっていないか、はじめの公開の前に `cf hyperdrive list` で確かめます
- `.env.deploy` の `DATABASE_URL` は、Worker の秘密には入りません（`--secrets-file` は、ファイルの値を全部 Worker の秘密にするので、`apps/api/deploy.mjs` が `DATABASE_URL` を除いたコピーを渡します）。サーバの Worker が使うのは、Hyperdrive の接続だけです
- Neon の既定の接続文字列にある `sslmode=require` は、`pg` が「`verify-full` と同じ扱いにする」という警告を出しますが、動きます。TLS の要る DB は、接続文字列に `?sslmode=verify-full` を付けます
- Workers の中では、リクエストごとに接続を作り、応答のあとで閉じます（`apps/api/src/worker.ts`。DB に触らないリクエストは、接続を作りません）。手元の開発のときだけ、`pg` の通信に Node.js のソケット（`node:net`）を使います（PGlite は、細切れに届く通信が同時に重なると取り違えるため）。公開したものは、Cloudflare の標準の経路のままです

## サーバを起こさずに確かめる

`docs/rules.md` の同じ名前の節の続きです。`hono` コマンド（`@hono/cli`）のリクエストは Vite を通り、`pnpm dev` と同じ形（`DATABASE_URL` の手元の DB と、`apps/api/.dev.vars` の秘密）で動きます（入口の `apps/api/src/index.ts` は、引数に渡さなくてかまいません）。

- `pnpm --filter @app/api db`（PGlite）は、起こしたコマンドが終わらないので、確かめ終わったら、その `pnpm` に `kill` を送って止めます（`pnpm dev` を動かしているときは、流さず、止めません）。`db:run` は、終わっても止まらず、`<<EOF` も `&&` も使えないので、ここでは使いません
- `DATABASE_URL` が無いと、`/api/health` でも `Hyperdrive binding "HYPERDRIVE" must define dev.connectionString for local development.` で止まります（別々のシェルで流すときは、行ごとに頭へ付けます）。`apps/api/.dev.vars`（`dev:env` が作る）が無いと、ログインに触れる道が 500 になります。`drizzle-kit migrate` は、初回と、migration を足したあとに流します
- `routes` に `-e pg` が無いと、`pg` を束ねられず、`Dynamic require of "events" is not supported` で止まります（`request` と `batch` は Vite を通るので、要りません）
- `hono diff` が動かないのは、それが作る一時の作業フォルダから、リポジトリの一番上の `node_modules` が見えないためです（vite は入っています）。変えたあとの確かめは、次の `hono batch` でします

ログインした流れ（登録 → メモを足す → 一覧 → 消す → ログアウト）は、1 回の `hono batch` で、上から順に流し、Cookie を引き継ぎます（登録のあとの行は、ログインした形で通ります）。`-H 'origin: …'` の番号は、`http://localhost:` で始まれば、どれでもかまいません。

```bash
pnpm --filter @app/api exec hono batch --compact -H 'origin: http://localhost:3000' - <<EOF
{"method":"POST","path":"/api/auth/sign-up/email","body":{"name":"t","email":"t$(date +%s)@example.com","password":"password-1234"},"expect":{"status":200}}
{"path":"/api/notes","expect":{"status":200,"body":{"notes":[]}}}
{"method":"POST","path":"/api/notes","body":{"body":"first note"},"expect":{"status":201,"body":{"note":{"body":"first note"}}},"save":{"id":".note.id"}}
{"path":"/api/notes","expect":{"status":200}}
{"method":"DELETE","path":"/api/notes/{{id}}","expect":{"status":204}}
{"method":"POST","path":"/api/auth/sign-out","body":{},"expect":{"status":200}}
{"path":"/api/notes","expect":{"status":401}}
EOF
```

- `save` は答えの値を持ち越し（`{{id}}` で使う）、`--compact` は、`expect` が合わなかった行と合計（`summary`）だけを出します。`failed` が 0 になるまで直します。`hono request` は、流すたびに Vite を起こすので、続けて何本も流しません
- `/api/auth/*` への POST に `origin` のヘッダーが無いと、`403 Missing or null Origin` です（`http://localhost:` で始まれば、番号はどれでもかまいません）
- 登録のメールアドレスは、毎回変えます（データは手元の DB に残り、同じメールアドレスは 2 度目に断られます。上は、時刻を入れています）。まっさらに戻すには、DB を止めて `apps/api/.data` を消し、起こし直して、`drizzle-kit migrate` を流し直します
