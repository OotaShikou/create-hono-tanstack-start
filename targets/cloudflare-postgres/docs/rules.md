## Cloudflare の DB（PostgreSQL）

- **公開先の DB には、公開（`pnpm deploy:cf`、サーバだけなら `pnpm --filter @app/api run deploy --secrets-file .env.deploy`）が migration を当てる。**
- **Cloudflare では Hyperdrive のキャッシュを切った設定を使う**（既定のままだと、読み取りが 60 秒古い結果を返す。公開のコマンド〔`apps/api/deploy.mjs`〕が、作るときに切る。ダッシュボードで作り直したときの切り方は README の「Cloudflare で使う」）。
- **`.env.deploy` の `DATABASE_URL` を Worker の秘密に入れない**（`--secrets-file` はファイルの値を全部秘密にするので、除いて渡す `apps/api/deploy.mjs` を通し、`cf deploy --secrets-file .env.deploy` を直に流さない）。

## サーバを起こさずに確かめる

`hono` コマンド（`@hono/cli`）で、サーバを起こさずに API を確かめる（リポジトリの一番上で。`pnpm dev` と同じ手元の DB と `apps/api/.dev.vars` を使う）。`pnpm dev` を動かしていないときは、先に `pnpm --filter @app/api db` をバックグラウンドで起こし、終わったら止める（`db:run` は使わない）。`DATABASE_URL` の 54320 は、手元の DB の番号なので、変えたら、同じ番号に合わせる。

```bash
export DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54320/postgres
pnpm --filter @app/api dev:env && pnpm --filter @app/api exec drizzle-kit migrate
pnpm --filter @app/api exec hono routes --plain -e pg
pnpm --filter @app/api exec hono request /api/health --compact
```

ログインした流れは、`hono batch` で 1 回に流す（Cookie を引き継ぐ。`/api/auth/*` への POST には `-H 'origin: http://localhost:3000'` が要る。`http://localhost:` で始まれば、番号は何でもよい）。流れの例と、つまずく所は README の「サーバを起こさずに確かめる」。`hono diff` は、このテンプレートでは動かない（`vite is not installed in this project` と出るが、入れ直さない）。
