## Running on Node.js

Both local development and deployment run on Node.js. Locally, the web app (Vite) and the API (Node.js) start separately, and the web app's `/api` is routed to the API.
[node] When you deploy, `apps/server` becomes a single Node.js server that combines the web app and the API.
[aws] When you deploy, `apps/server` becomes a single server that combines the web app and the API, and it runs as one Lambda function (the entry file is `apps/server/src/lambda/server.ts`; see "Deploy to AWS" below).
Because the web app and the API run in the same place, you need neither CORS settings nor `VITE_API_URL`.

| Location                  | Contents                                                                                                                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/api/src/dev.ts`     | The entry file for the API alone in local development. On an edit, only the API reloads                                                           |
| `apps/web/vite.config.ts` | Config for the local web app (Vite). It routes `/api` to the API; the server URL is `/api`                                                        |
| `apps/server`             | The server for deployment that combines the web app and the API (`/api/*` is the API, `/assets/*` static files, the rest rendered by the web app) |
| `.env`                    | Local secrets and settings. `pnpm dev` reads it                                                                                                   |

### Local development

`pnpm dev` starts the local database, the API, and the web app.

- The web app and the API are both available at http://localhost:<the WEB_PORT number> (to check the API, open http://localhost:<the WEB_PORT number>/api/health). The API runs on the `API_PORT` port, and the web app's `/api` is routed there. The ports are `WEB_PORT` (web app) and `API_PORT` (API) in `apps/api/src/limits.ts`, and the web app's Vite config (`apps/web/vite.config.ts`) and the API entry file (`apps/api/src/dev.ts`) read them from there. If the web app's port is in use, it stops with a clear message instead of silently moving to another port
- When you edit an API file, only the API reloads automatically (you do not need to restart)
- If the `API_PORT` port is used by something else, change `API_PORT` in `apps/api/src/limits.ts`, or, for a one-time change, set a port as in `API_PORT=<another number> pnpm dev` (the environment variable takes precedence, and the web app's proxy target changes with it). Do not write it in `.env` (the web app's config does not read `.env`)
- Local secrets are in `.env` at the top of the repository (created automatically when the project is generated, and not tracked by git). When it is missing, as right after a clone from GitHub, `pnpm dev` creates it with a random `BETTER_AUTH_SECRET` and a `BETTER_AUTH_URL` (it prints one line saying so). To write it yourself, copy `.env.example` to `.env` and set `BETTER_AUTH_SECRET` to a random string of at least 32 characters
- After you change `.env`, restart `pnpm dev`
- `BETTER_AUTH_URL` in `.env` is the URL where you open the web app, and it is `http://localhost:<the WEB_PORT number>` locally (this overrides the default described in the "Values the server reads" table above, which is `http://localhost:<the API_PORT number>` when you leave it out). When you deploy, change it to the deployed URL. `.env` does not read `limits.ts`, so changing `WEB_PORT` does not automatically change the port on this line. Email-and-password sign-up and sign-in work even if you do not align them (locally, requests from a web app on any `http://localhost` port are accepted), but the return URL of Google and GitHub sign-in (`<BETTER_AUTH_URL>/api/auth/callback/google` and `…/github`) goes out of sync, so if you sign in with Google or GitHub, change the port on this line to match too
- The callback URLs for signing in with Google or GitHub are `http://localhost:<the WEB_PORT number>/api/auth/callback/google` and `http://localhost:<the WEB_PORT number>/api/auth/callback/github` when you run locally

Things to know:

- Build the web app with `pnpm --filter @app/web build`; the output goes to `apps/web/dist` (`pnpm check:routes` runs the same build). The server URL is fixed to empty, so `VITE_API_URL` is not needed
- When deployed, only `/assets/*` is returned as static files. If you want to return files from another location, add them in `apps/server/src/app.ts`
