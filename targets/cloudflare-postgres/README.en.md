## Cloudflare database (PostgreSQL)

After you change tables, `pnpm deploy:cf` applies migrations to the deployed database (`pnpm --filter @app/api run deploy --secrets-file .env.deploy` if you deploy only the server).

### Use on Cloudflare

Workers reach PostgreSQL through Cloudflare [Hyperdrive](https://developers.cloudflare.com/hyperdrive/) (a mechanism that reuses connections to make them faster).

1. Set up a PostgreSQL database, and write its connection string after `DATABASE_URL=` in `apps/api/.env.deploy` (it is not tracked by git)
2. Sign in, then run `pnpm deploy:cf`

Before deploying the server, `pnpm deploy:cf` (the server part is `apps/api/deploy.mjs`) does the following.

1. Applies migrations to the database in `DATABASE_URL`
2. Looks for a Hyperdrive with the same name (`my-app`). If there is none, it creates one by splitting `DATABASE_URL` into the host, database name, user, and password, and turns caching off
3. Deploys the server, passing it the Hyperdrive ID (the ID is not written in `cloudflare.config.ts`)

Things to know:

- **Hyperdrive caching is turned off.** By default, it remembers read results for 60 seconds, so things you just added do not show up in lists, and you may still appear to be signed in after signing out (this does not happen locally). The deploy command turns it off when it creates the Hyperdrive. If you recreate it in the dashboard, turn off **Caching** in the **Storage & Databases** > **Hyperdrive** settings
- A connection string often contains `&`, so wrap it in `'` when you write it in a shell command (in `.env.deploy`, write it as it is, without quotes)
- For a database that has both a pooled endpoint and a direct endpoint (on Neon, the one with `-pooler` in the host name is the pooled endpoint), write the direct endpoint in `DATABASE_URL` (that is also the endpoint passed to Hyperdrive). Hyperdrive does the connection pooling
- If a Hyperdrive with the same name already exists, it is not recreated even if you change `DATABASE_URL`. To change where it connects, find the ID with `pnpm --filter @app/api exec cf hyperdrive list`, delete it with `pnpm --filter @app/api exec cf hyperdrive delete <ID>`, and then run `pnpm deploy:cf` again. The name is `HYPERDRIVE_NAME` in `apps/api/deploy.mjs`; before the first deploy, check with `cf hyperdrive list` that it does not collide with one from another project
- `DATABASE_URL` in `.env.deploy` does not go into the Worker's secrets (`--secrets-file` turns every value in the file into a Worker secret, so `apps/api/deploy.mjs` passes a copy without `DATABASE_URL`). The server's Worker uses only the Hyperdrive connection
- The `sslmode=require` in Neon's default connection string makes `pg` print a warning that it will be treated the same as `verify-full`, but it works. For a database that requires TLS, add `?sslmode=verify-full` to the connection string
- Inside Workers, a connection is created for each request and closed after the response (`apps/api/src/worker.ts`; a request that does not touch the database does not create one). Only in local development, `pg` communication uses a Node.js socket (`node:net`) (because PGlite can mix up traffic when data that arrives in small pieces overlaps). What you deploy uses Cloudflare's standard path as it is

## Check without starting the server

This continues the section of the same name in `docs/rules.md`. Requests from the `hono` command (`@hono/cli`) go through Vite and run the same way as under `pnpm dev` (with the local database in `DATABASE_URL` and the secrets in `apps/api/.dev.vars`) (you do not need to pass the entry file `apps/api/src/index.ts`).

- `pnpm --filter @app/api db` (PGlite) does not return after you start it, so when you are done, stop it by sending `kill` to that `pnpm` process (while `pnpm dev` is running, do not run it and do not stop it). `db:run` does not stop after the command ends and cannot take `<<EOF` or `&&`, so do not use it here
- Without `DATABASE_URL`, even `/api/health` stops with `Hyperdrive binding "HYPERDRIVE" must define dev.connectionString for local development.` (if you run the lines in separate shells, put it at the start of each line). Without `apps/api/.dev.vars` (which `dev:env` creates), any route that touches sign-in returns 500. Run `drizzle-kit migrate` the first time and after you add a migration
- Without `-e pg`, `routes` cannot bundle `pg` and stops with `Dynamic require of "events" is not supported` (`request` and `batch` go through Vite, so they do not need it)
- `hono diff` does not work because the temporary working folder it creates cannot see the `node_modules` at the top of the repository (vite is installed). After a change, check with the `hono batch` below

Send a signed-in flow (sign up → add a note → list → delete → sign out) in one `hono batch`: it runs the lines in order and carries cookies over (the lines after the sign-up run signed in). The port in `-H 'origin: …'` can be any number as long as the URL starts with `http://localhost:`.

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

- `save` keeps a value from an answer (use it as `{{id}}`), and `--compact` prints only the lines whose `expect` did not match, plus the total (`summary`). Fix the code until `failed` is 0. `hono request` starts Vite every time, so do not run it many times in a row
- A POST to `/api/auth/*` without an `origin` header gets `403 Missing or null Origin` (any number works as long as it starts with `http://localhost:`)
- Change the email address of the sign-up every time (the data stays in the local database, and the same address is refused the second time; the example above puts the time in it). To start from scratch, stop the database, delete `apps/api/.data`, start it again, and run `drizzle-kit migrate` again
