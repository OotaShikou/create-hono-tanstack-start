## Node.js

- **手元の開発は Node.js だけで動く。** `pnpm dev` が、手元の DB・API（`apps/api/src/dev.ts`。`tsx watch`。環境変数 `API_PORT`、なければ `apps/api/src/limits.ts` の `API_PORT`。既定 8787）・画面（`vite dev`。`limits.ts` の `WEB_PORT`。既定 3000。`strictPort`）を起こす。開く URL は http://localhost:3000 で、画面の `/api` を Vite（`apps/web/vite.config.ts` の `server.proxy`）が API に回す。`API_PORT` は `turbo.json` の `dev` の `passThroughEnv` が通す。設定は一番上の `.env`（`BETTER_AUTH_URL` の番号は `WEB_PORT` に合わせる。`.env` は `limits.ts` を読まない）。`.env` は、無ければ `pnpm dev` が作る（`apps/api/package.json` の `dev:env`。`BETTER_AUTH_SECRET` と `BETTER_AUTH_URL`）。
- **サーバの入口は、公開先ごとに別のファイル。** 手元の開発は `apps/api/src/dev.ts`、公開は `apps/server/src/` の下（`app.ts` が画面と API をまとめ、入口のファイルがそれを起動する）。`process` や `@hono/node-server` のような Node.js の API は、これらのファイル以外の `apps/api/src` に書かない（API のコードは、どの公開先でも同じに保つ）。
- **`apps/server` は、公開のときの、画面と API を 1 つにまとめた Node.js のサーバ。** `src/app.ts` の `createServer(db)` が、`/api/*` を `apps/api` の Hono に、`/assets/*` を静的ファイルに、残りを画面に渡す。API の中身は `apps/api` に書く。ここには足さない。
- **画面は、いつも同じ場所の `/api` を呼ぶ。** `apps/web/vite.config.ts` が `VITE_API_URL` を空に固定する（手元も公開も）。画面のビルドは `pnpm --filter @app/web build`。
- **`apps/server` の依存は、束ねるものを devDependencies に、束ねずに `node_modules` から読むものだけを dependencies に書く。** サーバは esbuild で 1 ファイルに束ねる（`build.mjs`）。
- **公開先のアカウントに触るコマンドは、人に頼まれたときだけ流す。**
