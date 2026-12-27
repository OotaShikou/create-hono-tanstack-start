# AGENTS.md

A pnpm monorepo. This is the only file to read every time. Before you write or change code, read "Everywhere" and the sections for the part you touch in `docs/rules.md` (for a screen, "Web app (`apps/web`)", "Shared UI components", and "Avoiding an AI-generated look"). Procedures are in `README.md`.

- `apps/api` … the server (Hono + Drizzle)
- `apps/web` … the web app (TanStack Start + Tailwind v4 + shadcn/ui)
- `apps/mobile` … the mobile app (Expo)
- `packages/rpc` … the shared entry point for calling the server (Hono RPC and TanStack Query hooks)
- `packages/i18n` … UI text (ja / en)

## Rules

- **The web app calls the server only through `@app/rpc` hooks.** Leave types to Hono RPC inference; do not write them by hand.
- **Only `apps/api/src/models/` touches the database.** The API has three layers: model → resource → route.
- **Routes that require sign-in go through `requireUser`.** Someone else's data returns 404, without revealing that it exists.
- **Build a new feature in the same shape as the sample notes (`notes`).**
- **For CRUD, run `pnpm g crud` first.**
- **Do not write unit tests.**
- **When you add or change behavior, add or fix the E2E (`e2e/web/`) and pass `pnpm e2e:web`.**
- **Pass `pnpm check` before you finish.** When ESLint stops you, fix the code instead of turning the rule off.
