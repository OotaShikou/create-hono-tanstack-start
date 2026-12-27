### Deploy to a Node.js server

It runs anywhere Node.js runs (your own server, Google Cloud Run, Fly.io, Render, AWS ECS, and so on). A `Dockerfile` is included, so you can package it as a Docker image and take it elsewhere.

Try the same shape as the deployment locally (use `pnpm dev` for day-to-day development):

```bash
pnpm build:node
pnpm start
```

The web app and the API are both served from http://localhost:<port> (the port is the environment variable `PORT`, or else `WEB_PORT` in `apps/api/src/limits.ts`). The local values are in `.env` at the top of the repository (created automatically when the project is generated, and not tracked by git; `pnpm dev` reads the same `.env`). `pnpm dev` uses the same `WEB_PORT` port, so you cannot run both at the same time (you can change the port, as in `PORT=3001 pnpm start`).

Build the Docker image:

```bash
docker build -t my-app .
```

- Run `pnpm install` first and commit `pnpm-lock.yaml` and `pnpm-workspace.yaml` (inside the image, dependencies are installed exactly as the lockfile says)
- `.env` is not included in the image. Pass the values when you run it (`docker run --env-file`, or the environment variable settings of your deploy target)
- When you deploy, set `BETTER_AUTH_URL` to the deployed URL and `BETTER_AUTH_SECRET` to a newly generated value
- When you expose it to the internet, put a reverse proxy (one that adds `X-Forwarded-For`) in front. If you expose it directly, the sign-in attempt rate limit becomes one count shared by everyone instead of one per user (because the server cannot tell the caller's IP). When `X-Forwarded-For` has several values (two or more proxies), better-auth does not trust it either, and the count is again shared by everyone. In that case, put the name of the header in which the proxy closest to the user writes a single user IP into the environment variable `CLIENT_IP_HEADER` (the count uses that header, and the rate limit works on the deployed server regardless of `NODE_ENV`)
- The rate limit (the better-auth default) takes effect only when `NODE_ENV` is `production`. The Docker image sets it, so the limit takes effect there. `pnpm start` does not set it, so the limit does not take effect
