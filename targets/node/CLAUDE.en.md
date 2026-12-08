## Node.js server

- **The deploy entry file is `apps/server/src/node.ts`.** It connects `createServer(db)` from `app.ts` to the database and starts it with `@hono/node-server` (it applies migrations on every startup).
- **The deploy shape is `pnpm build:node` (bundled into a single file with esbuild) and the `Dockerfile`.** `pnpm start` runs the same shape as the deployment locally (it reads `.env` at the top of the repository the same way `pnpm dev` does, and listens on `PORT` or, if unset, `WEB_PORT` in `limits.ts`; it is the same port as the `pnpm dev` web app, so you cannot run both at the same time).
