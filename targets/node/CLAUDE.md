## Node.js のサーバ

- **公開の入口は `apps/server/src/node.ts`。** `app.ts` の `createServer(db)` を、DB につなげて `@hono/node-server` で起こす（起動のたびに migration を当てる）。
- **公開の形は `pnpm build:node`（esbuild で 1 ファイルに束ねる）と `Dockerfile`。** `pnpm start` は、手元で公開と同じ形を動かす（一番上の `.env` を `pnpm dev` と同じく読み、`PORT`（なければ `limits.ts` の `WEB_PORT`）で待ち受ける。`pnpm dev` の画面と同じ番号なので、同時には動かせない）。
