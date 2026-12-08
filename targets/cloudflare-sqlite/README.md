## Cloudflare の DB（D1）

Cloudflare では D1 を使います。

### 手元の DB

`pnpm dev` が、手元の D1 に migration を当ててから、サーバを起こします。

- データは `apps/api/.cloudflare/state` に入ります（git には入りません）。このフォルダを消すと、まっさらに戻ります
- 中を見たいときは、`pnpm db:studio` を流します。[Drizzle Studio](https://orm.drizzle.team/drizzle-studio/overview) が起き、`https://local.drizzle.studio` を開くよう案内が出るので、ブラウザで開くと、表と行を見たり直したりできます（手元の 4983 番につなぎます。別の番号にするなら `pnpm db:studio --port <番号>`）。先に migration を当てるので、`pnpm dev` を止めていても使えます
- ブラウザに「ローカルネットワークへのアクセス」が止められていると Studio の画面に出たときは、その案内に従って許可します
- `pnpm dev` を動かしたまま、http://localhost:8787/cdn-cgi/local/explorer を開いても見られます（8787 は `API_PORT` の番号です）
- `sqlite3` で手元の D1 を読むときは、写しを取ってから読みます。D1 のファイルは、`apps/api/.cloudflare/state/v3/d1/miniflare-D1DatabaseObject/` の、`metadata.sqlite` ではないほうの `.sqlite` で、WAL の SQLite です。直に `sqlite3 -readonly` で開くと `unable to open database file` で落ち、`-readonly` なしで開くと、元のフォルダに `-shm` と `-wal` を作ります。`pnpm dev` が動いている間は、新しい書き込みが `-wal` にあり、`.sqlite` だけを写すと、あとから作ったアカウントなど、新しい行が読めません。`-wal` と `-shm` も一緒に別の場所へ写し、写しを `-readonly` なしで開きます（写しにも `-readonly` は使えません）

### D1 に migration を当てる

表を変えたあと、手元は、次の `pnpm dev` か `pnpm db:migrate:local` で当たります。公開した D1 には、`pnpm deploy:cf` が当てます（サーバだけなら `pnpm --filter @app/api run deploy`）。

### テスト

`pnpm test` は、メモリ上の D1（`apps/api/tests/env.ts` が `miniflare` で起こします）に migration を当ててから、`apps/api/tests/` のテストを流します。手元の D1（`apps/api/.cloudflare/state`）には触りません。`miniflare` の版は、`@cloudflare/vite-plugin` が使うものに揃えてあります。

### Cloudflare で使う

`apps/api/cloudflare.config.ts` の D1 には、ID を書いていません。`pnpm deploy:cf`（サーバの分は `apps/api/deploy.mjs`）が、同じ名前の D1 を探し、無ければ作って、migration を当ててから、サーバを公開します。公開のときに、`cf` が同じ名前の D1 を結びつけます。やることは、ログインして `pnpm deploy:cf` を流すだけです。

知っておくこと:

- D1 では、`db.transaction` が使えません
- D1 の名前は、`apps/api/cloudflare.config.ts` の D1 の `name` だけに書いてあり、`apps/api/deploy.mjs` もそこから読みます。名前を変えると、新しい名前の D1 が作られます（古い D1 は、そのまま残ります）
- 同じ名前の D1 が、このアカウントに別のものとしてもうあると、それに結びつけて migration を当てます。はじめの公開の前に、名前が重なっていないか `pnpm --filter @app/api exec cf d1 list` で確かめます
- 手元用の D1 の ID（`00000000-0000-4000-8000-000000000000`）は、`apps/api/cloudflare.config.ts` と `apps/api/package.json` の `db:migrate:local` の 2 か所に、同じ値で書いてあります。`cf` の migration のコマンドが、この形の ID しか受け付けないためです。開発のときだけ使われ、公開には使われません
- 親の表を作り直す migration は、D1 では子の表の行が消えることがあります（`DROP TABLE` が子の行まで消すため）。公開のときは migration が自動で当たるので、公開の前に、手元で行が残ることを確かめてください

### 定期実行（cron）の中で DB を使う

`scheduled` には Hono のアプリが通らないので、D1 は、`fetch` と同じに、`env` から作ります（`apps/api/src/worker.ts`）。

```ts
export default {
  fetch: (request: Request, env: WorkerEnv, ctx: ExecutionContext) =>
    app.fetch(request, { ...env, db: drizzle(env.DB, { relations }), CLIENT_IP_HEADER }, ctx),
  scheduled: async (controller: ScheduledController, env: WorkerEnv) => {
    const db = drizzle(env.DB, { relations })
    console.log(controller.cron, controller.scheduledTime, await db.query.notes.findMany())
  },
}
```
