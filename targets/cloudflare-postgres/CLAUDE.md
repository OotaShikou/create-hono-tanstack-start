## Cloudflare の DB（PostgreSQL）

- **公開先の DB には、公開（`pnpm deploy:cf`、サーバだけなら `pnpm --filter @app/api run deploy --secrets-file .env.deploy`）が migration を当てる。**
- **Cloudflare では Hyperdrive のキャッシュを切った設定を使う。** 既定のままだと、読み取りが 60 秒古い結果を返す（足したものが一覧に出ない・ログアウトが効かないように見える）。公開のコマンド（`apps/api/deploy.mjs`）が、作るときに切る。ダッシュボードで作り直したときの切り方は README の「Cloudflare で使う」。
- **`.env.deploy` の `DATABASE_URL` を Worker の秘密に入れない。** `--secrets-file` は、ファイルにある値を全部 Worker の秘密にする。`apps/api/deploy.mjs` が `DATABASE_URL` を除いたコピーを渡すので、`cf deploy --secrets-file .env.deploy` を直に流さない。

## サーバを起こさずに確かめる

`hono` コマンド（`@hono/cli`）は、サーバ（`pnpm dev`）を起こさずに、`apps/api` の道の一覧を見たり、リクエストを送ったりする。API だけを確かめる（画面は見ない）。リポジトリの一番上で、`pnpm --filter @app/api exec hono …` と流す。入口の `apps/api/src/index.ts` は、引数に渡さなくてよい。リクエストは Vite を通り、`pnpm dev` と同じ形（`DATABASE_URL` の手元の DB につながり、`apps/api/.dev.vars` の秘密が入る）で動く。先に手元の DB を起こしておく（下の最初の項）。

```bash
export DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54320/postgres
pnpm --filter @app/api dev:env
pnpm --filter @app/api exec drizzle-kit migrate
pnpm --filter @app/api exec hono routes --plain -e pg
pnpm --filter @app/api exec hono request /api/hello --compact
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

- **手元の DB は、上を流す前に起こしておく。** `pnpm --filter @app/api db` を、バックグラウンドで流す（PGlite は、起こしたコマンドが終わらない。確かめ終わったら、その `pnpm` に `kill` を送って止める）。`pnpm dev` を動かしているときは、DB が起きているので、これは流さず、止めない。`--docker-db` のときの `db` は、Docker の PostgreSQL を起こして終わる（こちらは確かめていない）。`db:run` は、ここでは使わない（コマンドが終わっても止まらず、`<<EOF` も `&&` も使えない）。
- **前準備は 3 つ。** `DATABASE_URL` は、`hono` を流すたびに要る（無いと、`/api/hello` でも `Hyperdrive binding "HYPERDRIVE" must define dev.connectionString for local development.` で止まる。別々のシェルで流すときは、行ごとに頭へ付ける）。`dev:env` は、`apps/api/.dev.vars` が無ければ作る（無いと、ログインに触れる道が 500 になる）。`drizzle-kit migrate` は、初回と、migration を足したあとに流す。
- **`routes` には、`-e pg` が要る。** `pg` を束ねられず、`Dynamic require of "events" is not supported` で止まる。`request` と `batch` は、Vite を通るので、要らない。
- **流れは、1 回の `hono batch` で流す。** 上から順に、1 回の起動で流し、Cookie を引き継ぐ（登録のあとの行は、ログインした形で通る）。`save` は答えの値を持ち越し（`{{id}}` で使う）、`--compact` は、`expect` が合わなかった行と合計（`summary`）だけを出す。`failed` が 0 になるまで直す。`hono request` は、流すたびに Vite を起こすので、続けて何本も流さない。
- **`/api/auth/*` への POST には、`origin` のヘッダーが要る。** `-H 'origin: http://localhost:3000'` を付ける（付けないと `403 Missing or null Origin`）。`http://localhost:` で始まれば、番号はどれでもよい。
- **登録のメールアドレスは、毎回変える。** データは手元の DB に残り、同じメールアドレスは 2 度目に断られる（上は、時刻を入れている）。まっさらに戻すには、DB を止めて `apps/api/.data` を消し、起こし直して、`drizzle-kit migrate` を流し直す。
- **`hono diff` は、このひな形では動かない。** `vite is not installed in this project` と止まるが、vite は入っている（入れ直さない）。`hono diff` が作る一時の作業フォルダから、リポジトリの一番上の `node_modules` が見えないため。変えたあとの確かめは、`pnpm test` と、上の `hono batch` でする。
- 確かめたのは、`@hono/cli` 1.0.0（PGlite）。
