## Cloudflare の DB（D1）

- **Cloudflare では D1 を使う。**
- **`db.transaction` を使わない。** D1 では使えない。
- **D1 は、1 つの文に渡せる値が 100 個まで。** 超えると `D1_ERROR: too many SQL variables` で落ちる（手元のテストの D1 でも同じ）。値の数は、列の数（既定値の列は数えない）× 行数。まとめて入れる（`insert().values([...])`）ときと、大きな `IN`（`inArray`・`where: { id: { in: [...] } }`）は、100 に収まるように分けて流す（見本のメモなら、1 行 3 個なので 33 行まで入り、34 行で落ちる。`IN` は 100 個まで入り、101 個で落ちる）。
- **公開した D1 には、公開（`pnpm deploy:cf`、サーバだけなら `pnpm --filter @app/api run deploy`）が migration を当てる。**
- **親の表を作り直す migration は、そのまま当てない。** D1 では、`DROP TABLE` が子の表の行まで消す。新しい表を別の名前で作って写し、子から先に落としてから名前を付け替える形に書き直し、公開の前に手元で行が残ることを確かめる（公開が migration を自動で当てる）。
- **サーバのテストの D1 は、`apps/api/tests/env.ts` が `miniflare` で起こす、メモリ上の D1。** 手元の D1（`apps/api/.cloudflare/state`）には触らず、`apps/api/migrations` を当ててからテストを流す。`miniflare` の版は `@cloudflare/vite-plugin` が使うものに揃える（beta なので、worker に渡す最小のスクリプトは `legacy.serviceWorkerScript` に書く）。

## サーバを起こさずに確かめる

`hono` コマンド（`@hono/cli`）は、サーバ（`pnpm dev`）を起こさずに、`apps/api` の道の一覧を見たり、リクエストを送ったりする。API だけを確かめる（画面は見ない）。リポジトリの一番上で、`pnpm --filter @app/api exec hono …` と流す。入口の `apps/api/src/index.ts` は、引数に渡さなくてよい。リクエストは Vite を通り、`pnpm dev` と同じ形（手元の D1 と、`apps/api/.dev.vars` の秘密が入る）で動く。

```bash
pnpm --filter @app/api dev:env
pnpm --filter @app/api db:migrate:local
pnpm --filter @app/api exec hono routes --plain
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

- **前準備は 2 つ。** `dev:env` は、`apps/api/.dev.vars` が無ければ作る（無いと、ログインに触れる道が 500 になる）。`db:migrate:local` は、手元の D1（`apps/api/.cloudflare/state`。`pnpm dev` と同じもの）に migration を当てる（初回と、migration を足したあと）。`pnpm dev` を動かしたままでも流せる（同じ D1 を同時に使って、確かめた）。
- **流れは、1 回の `hono batch` で流す。** 上から順に、1 回の起動で流し、Cookie を引き継ぐ（登録のあとの行は、ログインした形で通る）。`save` は答えの値を持ち越し（`{{id}}` で使う）、`--compact` は、`expect` が合わなかった行と合計（`summary`）だけを出す。`failed` が 0 になるまで直す。`hono request` は、流すたびに Vite を起こすので、続けて何本も流さない。
- **`/api/auth/*` への POST には、`origin` のヘッダーが要る。** `-H 'origin: http://localhost:3000'` を付ける（付けないと `403 Missing or null Origin`）。`http://localhost:` で始まれば、番号はどれでもよい。
- **登録のメールアドレスは、毎回変える。** データは手元の D1 に残り、同じメールアドレスは 2 度目に断られる（上は、時刻を入れている）。まっさらに戻すには、`apps/api/.cloudflare/state` を消して、`db:migrate:local` を流し直す。
- **`hono diff` は、このひな形では動かない。** `vite is not installed in this project` と止まるが、vite は入っている（入れ直さない）。`hono diff` が作る一時の作業フォルダから、リポジトリの一番上の `node_modules` が見えないため。変えたあとの確かめは、`pnpm test` と、上の `hono batch` でする。
- 確かめたのは、`@hono/cli` 1.0.0。
