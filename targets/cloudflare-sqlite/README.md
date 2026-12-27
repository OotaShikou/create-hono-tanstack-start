## Cloudflare の DB（D1）

Cloudflare では D1 を使います。

### 手元の DB

`pnpm dev` が、手元の D1 に migration を当ててから、サーバを起こします。

- データは `apps/api/.cloudflare/state` に入ります（git には入りません）。このフォルダを消すと、まっさらに戻ります
- 中を見たいときは、`pnpm db:studio` を流します。[Drizzle Studio](https://orm.drizzle.team/drizzle-studio/overview) が起き、案内に出る `https://local.drizzle.studio` をブラウザで開くと、表と行を見たり直したりできます（手元の 4983 番につなぎます。別の番号にするなら `pnpm db:studio --port <番号>`）。先に migration を当てるので、`pnpm dev` を止めていても使えます。ブラウザに「ローカルネットワークへのアクセス」が止められていると出たときは、その案内に従って許可します
- `pnpm dev` を動かしたまま、http://localhost:<API_PORT の番号>/cdn-cgi/local/explorer を開いても見られます
- `sqlite3` で読むときは、`apps/api/.cloudflare/state/v3/d1/miniflare-D1DatabaseObject/` の、`metadata.sqlite` ではないほうの `.sqlite`（WAL の SQLite）を、`-wal` と `-shm` と一緒に別の場所へ写し、写しを `-readonly` なしで開きます（直に開くと、`-readonly` では `unable to open database file` で落ち、なしでは元のフォルダに `-shm` と `-wal` を作ります。`pnpm dev` が動いている間は、新しい書き込みが `-wal` にあります）

### D1 に migration を当てる

表を変えたあと、手元は、次の `pnpm dev` か `pnpm db:migrate:local` で当たります。公開した D1 には、`pnpm deploy:cf` が当てます（サーバだけなら `pnpm --filter @app/api run deploy`）。

### Cloudflare で使う

`apps/api/cloudflare.config.ts` の D1 には、ID を書いていません。`pnpm deploy:cf`（サーバの分は `apps/api/deploy.mjs`）が、同じ名前の D1 を探し、無ければ作って、migration を当ててから、サーバを公開します。公開のときに、`cf` が同じ名前の D1 を結びつけます。やることは、ログインして `pnpm deploy:cf` を流すだけです。

知っておくこと:

- D1 では、`db.transaction` が使えません
- D1 の名前は、`apps/api/cloudflare.config.ts` の D1 の `name` だけに書いてあり、`apps/api/deploy.mjs` もそこから読みます。名前を変えると、新しい名前の D1 が作られます（古い D1 は、そのまま残ります）
- 同じ名前の D1 が、このアカウントに別のものとしてもうあると、それに結びつけて migration を当てます。はじめの公開の前に、名前が重なっていないか `pnpm --filter @app/api exec cf d1 list` で確かめます
- 手元用の D1 の ID（`00000000-0000-4000-8000-000000000000`）は、`apps/api/cloudflare.config.ts` と `apps/api/package.json` の `db:migrate:local` の 2 か所に、同じ値で書いてあります（`cf` の migration のコマンドが、この形の ID しか受け付けないため）。開発のときだけ使われ、公開には使われません
- 親の表を作り直す migration は、D1 では子の表の行が消えることがあります（`DROP TABLE` が子の行まで消すため）。公開のときは migration が自動で当たるので、公開の前に、手元で行が残ることを確かめてください

## サーバを起こさずに確かめる

`docs/rules.md` の同じ名前の節の続きです。`hono` コマンド（`@hono/cli`）のリクエストは Vite を通り、`pnpm dev` と同じ形（手元の D1 と、`apps/api/.dev.vars` の秘密）で動きます（入口の `apps/api/src/index.ts` は、引数に渡さなくてかまいません）。

- `apps/api/.dev.vars`（`dev:env` が作る）が無いと、ログインに触れる道が 500 になります。`db:migrate:local` は、手元の D1（`apps/api/.cloudflare/state`。`pnpm dev` と同じもの）に migration を当てます（初回と、migration を足したあと。`pnpm dev` を動かしたままでも流せます）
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
- 登録のメールアドレスは、毎回変えます（データは手元の D1 に残り、同じメールアドレスは 2 度目に断られます。上は、時刻を入れています）。まっさらに戻すには、`apps/api/.cloudflare/state` を消して、`db:migrate:local` を流し直します
