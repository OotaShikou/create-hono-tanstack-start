## Cloudflare の DB（PostgreSQL）

- **公開先の DB には、公開（`pnpm deploy:cf`、サーバだけなら `pnpm --filter @app/api run deploy --secrets-file .env.deploy`）が migration を当てる。**
- **Cloudflare では Hyperdrive のキャッシュを切った設定を使う。** 既定のままだと、読み取りが 60 秒古い結果を返す（足したものが一覧に出ない・ログアウトが効かないように見える）。公開のコマンド（`apps/api/deploy.mjs`）が、作るときに切る。ダッシュボードで作り直したときの切り方は README の「Cloudflare で使う」。
- **`.env.deploy` の `DATABASE_URL` を Worker の秘密に入れない。** `--secrets-file` は、ファイルにある値を全部 Worker の秘密にする。`apps/api/deploy.mjs` が `DATABASE_URL` を除いたコピーを渡すので、`cf deploy --secrets-file .env.deploy` を直に流さない。
