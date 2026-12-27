# Rules

Read "Everywhere" and only the sections for the part you touch. Procedures and detailed explanations are in README.md ("README, under '…'" below names a section of it). When you replace the sample notes, see "Files to touch when replacing the sample (notes) with your own feature" in the README.

## Everywhere

- **When `docs/plan.md` exists, follow `docs/playbook.md`.** `docs/plan.md` is the sheet that says what to build (created with `pnpm g plan "<what to build>"`).
- **Do not write comments** (the ESLint rule `local/no-comments`; `pnpm lint:fix` removes them). Move explanations into names, structure, or the README. ESLint does not check CSS / YAML, so check those by hand.
- **Code must pass type checking under `tsconfig.base.json` (`strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`).** Check index results for `undefined` before using them, and write type-only imports with `import type`.
- **Do not write the same expression twice.** The skeleton of a screen is `components/center-screen.tsx`, and the display of a failure is `components/error-text.tsx`. Constants such as limits go in `apps/api/src/limits.ts` (a file that imports nothing), and the server's zod and the web app's `maxLength` use the same value.
- **Do not swallow failures.** Do not use an empty `catch`, a branch that only does `if (error) return`, or a fire-and-forget `void promise` (ESLint rejects Promises that are not `await`ed). Show failures in a visible form with `ErrorText`.
- **Do not write secrets.** Do not commit API tokens, secrets, or deployed URLs. IDs such as a database ID are not secrets, so they may be written in configuration.

## Tools (`tools/`)

- `tools/ts-diagnostic-filter` … a tsserver plugin that hides only TS2589 in the editor (it does not change tsc's results)
- `tools/ensure-env.mjs` … creates the local secrets file (not tracked by git) before `pnpm dev` if it is missing
- `tools/deploy-ready.mjs` … prints which of the steps a person has to do before deploying (the GitHub repository, `gh`, and registering the Secrets and Variables of the deploy target) are done and which are left (`pnpm deploy:ready`; exit code 0 when everything is done, 1 when something is left). It asks `gh` only for a list of names and never reads the values. The steps it checks are in `tools/deploy-ready/*.json` (one set per deploy target; a target without it has no way to deploy from GitHub)

## Server (`apps/api`)

- **Split the API into three layers.** `models/<entity>.ts` does only database reads, writes, and predicates (the only place that touches the database; like `noteModel(db)`, it returns an object of functions; no classes), `resources/<entity>.ts` holds only the shape the API exposes, and `routes/<name>.ts` only validates with zod, receives the model with `c.var.di.get('notes')`, calls it, and returns the resource with `c.json` (ESLint stops imports that cross these boundaries). Branch on status codes in routes (because they become the types of the RPC client).
- **Add a new API in the order of "Add an API" under "Adding features" in the README** (model → `src/container.ts` → resource → route → `.route()` in `src/index.ts` → hooks and export in `packages/rpc`).
- **For a CRUD feature (list, add, edit, delete), run `pnpm g crud <name> <field>:<type> …` before writing it by hand.** It creates the table, migration, API, hooks, screen, and E2E test (`e2e/web/`) in the same shape as the sample notes, with the same shared parts (the generator is in the `create-hono-tanstack-start` package, not in the app). There are five types, `string`, `text`, `integer`, `date`, and `boolean`; a `?` after the type makes a field optional (it cannot be used on `boolean`, and at least one required field is needed). Fix the generated code for other types and a navigation link (README, under "Adding features").
- **Register dependencies (models, things that call external APIs, and so on) in one place, `apps/api/src/container.ts`, and receive them in routes with `c.var.di.get('…')`** ([InferDI](https://inferdi.com); README, under "Add a dependency" in "Adding features"). Do not create anything that holds `env` or `db` at the top level of a module. An entry point that is not a request (a scheduled job, for example) opens a scope itself with `openScope(env)` and closes it with `await scope.dispose()` when it is done.
- **Do not pass `undefined` to a model's `where` (Drizzle RQB v2).** It passes the type check but fails at run time with `Unexpected 'undefined' in filter value` (`where: undefined` fails too). To skip a condition, use `EmptyFilter` from `drizzle-orm` (`where: { id: id ?? EmptyFilter }`) or branch on the shape of the whole condition (`EmptyFilter` returns everything, so never use it for per-user filtering).
- **Routes that require sign-in go through `requireUser` (`apps/api/src/user.ts`).** Narrow per-user data by passing the user's id to the model, and return 404 for someone else's data, without revealing that it exists. For a new route, add a check to `e2e/web/guard.spec.ts` that it returns 401 without signing in.
- **`GET /api/health` (`apps/api/src/routes/health.ts`) is not part of the sample** (it tells whether the server has started, and the `webServer` in `e2e/web/playwright.config.ts` uses it to wait). Keep it when you remove the notes.
- **Keep the server code in a form that runs on every deploy target.** In `apps/api/src`, do not write types or APIs that belong to only one deploy target anywhere except that deploy target's entry file. Read configuration values from `c.env` (`apps/api/src/bindings.ts`).
- **Hono is version 5 (`hono ^5`).** The modules named after a deploy target (such as `hono/aws-lambda`) moved out of `hono` in 5, so use the `@hono/*` packages. Errors are handled in one place, `app.onError` in `apps/api/src/index.ts` (even a thrown value that is not an `Error` reaches it). Passing a value that cannot be JSON, such as `c.json(undefined)`, throws an exception.
- **Do not put values passed to the database in failure logs.** Do not print a failure whole with `console.error(error)`; send it through `logFailure` (`apps/api/src/log.ts`) (because a Drizzle error's message can contain the SQL and the values passed to the database). The 500 response and its logging happen in one place, `app.onError` (a middleware that inspects `c.error` cannot suppress Hono's default output of the whole error).
- **Do not build the text of input errors (400) on the server** (it could be in only one language). The server returns a code from `apps/api/src/limits.ts` (`NOTE_ERRORS`), and a hook (the sample is `ADD_NOTE_ERRORS` in `packages/rpc/src/features/notes/addNote.ts`) turns it into `t()` text (README, under "Returning input errors" in "Adding features").
- **The local port numbers live in one place: `WEB_PORT` (web app) and `API_PORT` (server) in `apps/api/src/limits.ts`.** The default server URL (`DEFAULT_API_URL` and `apps/api/src/origins.ts`) is derived from them too, so do not write port numbers in other files (if they clash, change only these). The server URL is set in one place, `DEFAULT_API_URL` and `configureRpc`. The port a local database uses is not here (the section about the local database that "Run locally" in the README points to lists where the number is written).
- **Security headers go on both sides.** On the server, `apps/api/src/securityHeaders.ts` and CORS (`apps/api/src/origins.ts`; only `WEB_ORIGIN`, the origin of `BETTER_AUTH_URL`, and local `localhost`); on the web app, the `headers` in `apps/web/src/routes/__root.tsx` (CSP with a nonce). When you call a new destination, add it to the CSP's `connect-src` (to let a web app on another origin read a response header, see "Adding features" in the README).

## Code that calls the server (`packages/rpc`)

- **Types come from Hono RPC inference alone.** The server validates input with `zValidator` from `@hono/zod-validator`; the client uses `InferRequestType<RpcClient[...]>['json' | 'param' | 'query']` and `Awaited<ReturnType<typeof fetcher>>`. Do not write entity types by hand.
- **Fetch data only with TanStack Query.** Reads use `useQuery` plus a module-level fetcher (throw `rpcError` for anything other than 200), writes use `useMutation` plus `mutate(input, { onSuccess })`, and invalidation uses one `invalidateXxx` next to the query key. If you branch on every status of a response, the type of `res` ends up as `never` and the type check fails, so extract it first with `const { status } = res` (the sample is `deleteNote`).
- **While offline, fail reads and writes immediately instead of queuing them** (`networkMode: 'always'` in `packages/rpc/src/query.tsx`; README, under "Shared UI components").
- **A failed write always appears on screen** (the `MutationCache` shows it as a toast). **Only write hooks that already show the reason inside the screen get `meta: INLINE_ERROR`** (so it is not shown twice). If you add it, check that exactly one reason appears when you stop the server or return 500 or 429.

## Web app (`apps/web`)

- **The web app calls the API only through `@app/rpc` hooks.** ESLint stops importing `@app/api` or `hono/client` in `apps/web/src`, and importing `@app/api` as a value in `packages/rpc` (types, and `@app/api/limits` with only constants, are allowed).
- **When the user is signed out, discard the data already fetched** (`clearRpcCache` in `apps/web/src/routes/_app.tsx`, so the next person to sign in is not shown the previous person's data).
- **Do not write UI text in code.** Add a key to `packages/i18n/src/locales/<ja|en>/<section>.ts` and look it up with `t('section.key')` (components use `useTranslation()`; modules that do not run on the server use `t` from `@app/i18n`), and when you add to ja, add the same to en in the same shape. After you change text used by a server-rendered page, restart `pnpm dev`.
- **The language is decided by the request's `Accept-Language` on the server and by the `<html lang>` that the server emitted in the browser.** Look up server-rendered text with `useTranslation()` or with the `t` of `match.context.i18n` in `head`, not with the module-level `t`, and do not switch the language of the shared i18next in the middle of a request (README, under "How the language is chosen" in "Adding features").
- **Give UI components test IDs (IDs for E2E).** Put `data-testid` on the outermost element of a screen and on pressable and input components (`<screen>-<component>`, lowercase alphanumerics and hyphens; a field's error is `<id>-error` and its hint is `<id>-hint`). The ESLint rule `local/test-ids` stops a missing one (when you add a component, add its name to `TEST_ID_PARTS` in `eslint.config.mjs`).
- **Test IDs on the sign-in screen (`components/login-form.tsx`) are `login` and `login-<component>`** (`login-submit` is replaced by `login-sign-up` at `/login?mode=signup`).
- **Screens that call the server use `ssr: false`.** The QueryClient in `packages/rpc` is a single shared instance, so rendering on the server would mix data between users.
- **The web app uses Tailwind utilities only.** Sizes and motion are defined only in `globals.css`. `apps/web/src/components/ui/` and `routeTree.gen.ts` are generated files, so do not edit them by hand.
- **Add shadcn components with `yes n | pnpm --filter @app/web exec shadcn add <name>`** (in a shell run by an AI, it hangs on the overwrite question even with `--yes`, and with `< /dev/null` it silently adds nothing). After adding, look at `git diff apps/web/package.json`, and if npm's `cn` was added, fix it as described under "Add a UI component" in "Adding features" in the README.
- **ESLint (`react-hooks`) enforces the Rules of Hooks** (`apps/web/src` and `packages/rpc/src`).

## Sign-in (better-auth)

- **Sign-in uses better-auth** (`apps/api/src/auth.ts`; settings, the rate limit, and the cookie name are in "Set up sign-in" in the README). Receive `createAuth(env)`, registered as `auth` in `container.ts`, with `c.var.di.get('auth')`. Leave sign-in and its failure messages to `@app/rpc` (`useSignInForm`, `failureOf`, `sessionFailure`), and tell failures apart by the error code (not by the message). Pass a new entry file the name of the header that carries the user's IP (`CLIENT_IP_HEADER`) (so the rate limit applies).
- **Open the sign-in endpoints (the HTTP entry points that better-auth exposes) only if they are used.** Put unused endpoints in `CLOSED_PATHS` in `apps/api/src/auth.ts` and kept ones in `KEPT` in `e2e/web/auth-surface.spec.ts` (move an endpoint to `KEPT` when you add a feature that needs it; when an upgrade of better-auth adds endpoints and `pnpm e2e:web` fails, put each in one of the two; before putting one in `CLOSED_PATHS`, `grep` for both its path (kebab-case) and its method name (camelCase) to make sure the app does not call it). README, under "Sign-in endpoints" in "Set up sign-in".
- **When you add a feature to delete the account, refuse a request that has no password** (with better-auth's defaults, within a day of signing in, it deletes even without a password; how to refuse is in "Set up sign-in" in the README).

## Mobile app (`apps/mobile`)

- **The mobile app (`apps/mobile`) uses the same `@app/rpc` hooks and the same sign-in (better-auth's `@better-auth/expo`) as the web app, and the same ESLint rules.** Give each component the same `testID` value as the matching component of the web app (example: `login-email`), and give pressable components an `accessibilityLabel` for screen readers (from the same `t()` key as the web app). Keep `scheme` and `cookiePrefix` matched with the server, and colors in one place (`apps/mobile/README.md`).
- **In the mobile app (`apps/mobile`), call `clearRpcCache()` on sign-out in `useLayoutEffect`.** With `useEffect`, it discards the fetch that the sign-in screen started in the same render, and the screen stays on "Loading…".

## Shared UI components

Before you build or change a screen (`apps/web/src`), read "Shared UI components" in the README. Do not build a new component for a role that one of these already plays.

Components: `useOnce`, `SubmitButton`, `FormField`, `useFormError`, `notify`, `INLINE_ERROR`, `ConfirmBox`, `useDisclosure`, `useDiscardGuard`, `DiscardConfirm`, `useDraft`, `DraftForm`, `DeleteConfirm`, `EmptyState`, `RowsPlaceholder`, `ErrorText`, `LoadError`, `Loading`, `pressed`, `titleMeta`, `useDocumentTitle`, `AppBrand`, `APP_MARK_HREF`, `PAGE_WIDTH`, `TEXT_LINK`
Password fields use `PasswordInput`.

- **Wrap write submissions in `useOnce` (`lib/once.ts`).** TanStack Query's `isPending` does not become true until the next render, so a quick second press or repeated Enter sends twice.
- **On a server-rendered page (a page without `ssr: false`), fields must keep text typed before hydration.** The submit button is `SubmitButton`, which cannot be pressed until hydration (a press before hydration triggers the browser's ordinary submission, and the typed text disappears). Do not let React hold a field's value; give it a `name` and read it from `FormData` (if React holds it, the typed text reverts to empty on the first re-render after hydration). For a `<textarea defaultValue>` with an initial value, React 19 overwrites the typed text with the initial value, so start it empty and, after hydration, put in the initial value if it is still empty.

## Avoiding an AI-generated look

The sample screens are built without decoration whose only purpose is to show that it can be made. When you add or change a screen, keep to the rules below. Use color, motion, and borders only to show a state or the order of importance.

- **No decorative effects.** No gradients, frosted glass, blurred glows, scroll parallax, animated borders, or blinking that exist only for decoration. Use motion only to show that a state changed (`animate-enter`, the spinner and the skeleton while loading).
- **Keep the colors neutral, with one brand color at most.** Do not make purple or indigo (violet, indigo) the default primary color. Do not swing the other way, either, to a cream paper background, serif or mincho headings, or terracotta and sage accents. Decide the look from how the app is really used and what problem it handles.
- **No small decorative label above a heading.** A tiny, uppercase, wide-spaced, monospace number or tag (such as "01 — …") is not needed when the heading says it. Use monospace only for real terminal output and for sequence numbers.
- **No emoji in headings, buttons, navigation, or list items.** Use icons only when they mean something, and from one set with a uniform stroke width (Lucide).
- **Show a status mark only for an unusual state.** Do not put a blinking dot or a mark such as "ACTIVE", "LIVE", or "SYNCED" on a state that never changes. Use marks for disconnected, error, and syncing (3 left).
- **No cards inside cards.** Do not line up many cards of the same size, and do not add colored tabs. Separate with spacing, dividing lines, and type size; make the main work area large and the small print small.
- **Write screen text about the user's task.** Do not write how it is built (the technology or the mechanism), the server's state or an HTTP status, the names of database fields, or sales talk ("elevate", "unleash", "seamless", "intuitive", "next-generation"). Use concrete nouns for headings, such as "Projects" and "Open tasks".
- **Do not put an explanation beside a button that says the same thing.** Do not put "Sign in to get started" above a sign-in button. Do not write an instruction on a button that cannot be pressed.

## Checking behavior (E2E)

- **Do not write unit tests. When you add or change behavior, add or fix an E2E that goes through it.** For the web app, it is `e2e/web/` (Playwright; `pnpm e2e:web`; the samples and how to run them are in "Checking behavior (E2E)" in the README).
- **For the mobile app (`apps/mobile`), it is `apps/mobile/.maestro/` (Maestro; `pnpm e2e:mobile`).** Find components with `id:` (`testID`) and wait with `extendedWaitUntil`. The only place that finds something by text is the step that dismisses iOS's "Save Password?" prompt (what to prepare and how to run it are in `apps/mobile/README.md`).
- **An E2E finds components by ID, never by text** (text breaks when the language or the wording changes). Use `getByTestId` for the web app. Wait for the state of the screen, not for a fixed number of seconds (`expect(…).toBeVisible()`).
- **Create the data for a check with random names** (the email address comes from `newEmail()` in `e2e/web/shared.ts`, and the server URL and the password are imported from the same file; there is no way to delete an account, so the accounts an E2E creates stay in the local database; the E2E deletes the notes itself).
- **`pnpm e2e:web` uses the server and the web app if they are already running, and starts them if not** (if another app runs on the same port, it connects to that app). **E2Es take time, so they do not run in the check before a push or in CI.**

## Checks

```bash
pnpm check           # types, ESLint (fails even on warnings), and Prettier together
pnpm check:routes    # builds the web app and checks that routeTree.gen.ts is up to date
pnpm score           # rough code score (4 items, passing score 80). --json for machine-readable output
pnpm e2e:web         # E2E for the web app (when you add or change behavior; it takes time)
pnpm e2e:mobile      # E2E for the mobile app (needs Maestro and so on)
```

When an AI scores the code, it uses the result of `pnpm score --json` as is. The item texts, the passing score, and the formula (`SCORE_ITEMS`, `SCORE_TARGET`, and `scoreOf` in `apps/api/src/limits.ts`) and `tools/score.mjs` are the shared basis for scoring, so do not change them.

During development, the local husky hooks do the checking (what they stop is in "What's included" in the README). GitHub CI runs only when changes reach `main` (so that development does not use up the free GitHub Actions quota).
