## Node.js server

- **The deploy entry file is `apps/server/src/node.ts`** (it connects `createServer(db)` to the database and starts it with `@hono/node-server`; it applies migrations on every startup).
- **The deploy shape is `pnpm build:node` (bundled into a single file with esbuild) and the `Dockerfile`.** `pnpm start` runs the same shape as the deployment locally (it reads `.env` at the top of the repository and listens on `PORT` or, if unset, `WEB_PORT` in `limits.ts`, so you cannot run it at the same time as `pnpm dev`).
