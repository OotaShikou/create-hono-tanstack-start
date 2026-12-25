# CLAUDE.md

pnpm モノレポ。手順は README.md。

- `apps/api` … Hono + Drizzle + better-auth（サーバ）
- `apps/web` … TanStack Start + Tailwind v4 + shadcn/ui
- `apps/mobile` … Expo
- `packages/rpc` … Hono RPC のクライアントと TanStack Query のフック（サーバを呼ぶ共通の入口）
- `packages/i18n` … 画面の文言（ja / en）
- `tools/ts-diagnostic-filter` … エディタで TS2589 だけを隠す tsserver プラグイン（tsc の結果は変えない）
- `tools/ensure-env.mjs` … 手元用の秘密を入れたファイルが無ければ作る（`pnpm dev` の前に `dev:env` が呼ぶ）
- `e2e/web` … 画面の E2E（Playwright。`pnpm e2e:web`）
- `apps/mobile/.maestro` … スマホの E2E（Maestro。`pnpm e2e:mobile`）

## 決まり

- **コメントは書かない。** ESLint の `local/no-comments` で落ちる（`pnpm lint:fix` で消える）。説明が要るなら名前・構造・README に逃がす。CSS / YAML は ESLint が見ないので手で確かめる。
- **型検査は `tsconfig.base.json`（`strict`・`noUncheckedIndexedAccess`・`verbatimModuleSyntax`）で通す。** `apps/web`・`apps/api`・`packages/*` が継ぐ。配列の添字の結果は `undefined` を確かめてから使い、型だけの import は `import type` で書く。
- **型は Hono RPC の推論だけで足りる。** サーバは `@hono/zod-validator` の `zValidator` で入力を確かめ、クライアントは `InferRequestType<RpcClient[...]>['json' | 'param' | 'query']` と `Awaited<ReturnType<typeof fetcher>>`。エンティティの型を手で書かない。
- **API は 3 層に分ける。** `models/<entity>.ts` は DB の読み書きと判定だけ（DB に触るのはここだけ。`noteModel(db)` のように、DB を受け取って、関数の束を返す。クラスは使わない。`routes/` と `resources/` で `drizzle-orm` を import すると ESLint が止める）、`resources/<entity>.ts` は API に出す形だけ、`routes/<name>.ts` は zod で確かめて、model を `c.var.di.get('notes')` で受け取って呼び（`routes/` から model を直に import すると ESLint が止める）、404 などを返して resource を `c.json` するだけ。ステータスコードの分岐は routes に置く（RPC クライアントの型になるため）。
- **新しい API の足し方**: `models/<name>.ts` → `src/container.ts` に 1 行 → （出す形が要るなら）`resources/<name>.ts` → `routes/<name>.ts` → `src/index.ts` の `.route()` に 1 行 → `packages/rpc/src/features/<name>/` にフック → `packages/rpc/src/index.ts` から export。
- **依存（model・外の API を呼ぶ部品など）は、`apps/api/src/container.ts` の 1 か所に登録し、ルートでは `c.var.di.get('…')` で受け取る**（[InferDI](https://inferdi.com)。型は登録から付くので、手で書かない。クラスもデコレータも使わない）。足し方は 2 行: ① `container.ts` に、`.registerFactory('mailer', (c) => mailer(c.get('env')), ['env'], 'scoped')` のように 1 行足す（`['env']` は、この部品が使うものの名前。`env` は `Bindings`、`db` は `env.db`。名前を書き間違えると、型で落ちる） ② ルートで `c.var.di.get('mailer')`（ルートの型は、ログインが要るなら `UserEnv`（`user.ts`）、要らないなら `DiEnv`（`container.ts`））。部品は、リクエストごとに作り直す（`'scoped'`）ので、DB や設定がリクエストごとに渡る公開先でも、同じ書き方で動く。リクエストごとにスコープを開いて閉じるつなぎは、`apps/api/src/scope.ts` の短いミドルウェア（InferDI の Hono 用の部品は使わないので、Hono の版に縛られない。閉じるのに失敗しても、応答は壊さず、記録する）。モジュールの一番上で、`env` や `db` を持つ部品を作らない。定期実行など、リクエストではない入口は、`openScope(env)` で自分でスコープを開き、終わったら `await scope.dispose()` で閉じる。
- **model の `where` に `undefined` を渡さない（Drizzle の RQB v2）。** `where: { createdBy: x }` の `x` が `undefined` だと、型は通るのに、実行時に `Unexpected 'undefined' in filter value` で落ちる（`where: undefined` も）。条件を飛ばすなら、`drizzle-orm` の `EmptyFilter` を値にする（`where: { id: id ?? EmptyFilter }`）か、条件の形ごと分ける。`EmptyFilter` の条件では絞られず、全部が返るので、利用者ごとの絞り込み（`createdBy`）には使わない。
- **ログインが要るルートは `requireUser`（`apps/api/src/user.ts`）を通す。** 利用者ごとのデータは、model に利用者の id を渡して絞る。ほかの人のものは、あることを知らせずに 404 を返す。通し忘れると、ログインなしで使えてしまうので、新しいルートは、ログインなしで呼ぶと 401 になることを、`e2e/web/guard.spec.ts` に足す。
- **`GET /api/health`（`apps/api/src/routes/health.ts`）は、サーバが起きたかを見る道で、見本ではない。** ログインなしで開け、`{ status: 'ok' }` を返す。`e2e/web/playwright.config.ts` の `webServer` が、サーバが起きるのを待つのに使う。メモを外すときも、残す。
- **サーバのコードは、どの公開先でも動く形に保つ。** `apps/api/src` では、公開先だけの型や API を、公開先ごとの入口のファイル以外に書かない。設定の値は `c.env`（`apps/api/src/bindings.ts`）から読む。
- **Hono は 5 を使っている（`hono ^5`）。** 公開先の名前がついた部品（`hono/aws-lambda`・`hono/cloudflare-workers` など）は、5 で `hono` の外に出たので、使わず、`@hono/*` のパッケージ（`@hono/aws-lambda`・`@hono/node-server` など）を使う。エラーを受けるのは、`apps/api/src/index.ts` の `app.onError` の 1 か所（5 では、`Error` ではない値を throw しても、ここに渡る）。踏みやすい点: `c.req.json()` は `unknown` を返す（型を指定するか、`zValidator` と `c.req.valid()` を使う）。`c.json(undefined)` のように、JSON にできない値を渡すと、例外になる。
- **失敗の記録に、DB に渡した値を載せない。** Hono の既定のエラー処理は、エラーを丸ごと `console.error` に出し、Drizzle のエラーには、流した SQL が入り、`paramsInErrors` を有効にしていると、DB に渡した値（利用者が書いた文など）も入る。`c.error` を見るミドルウェアでは、この既定の出力を止められない。そのため、入口の `app.onError`（`apps/api/src/index.ts`）が、応答を 500 の定型（`{ error: 'internal error' }`）にし、記録は `logFailure`（`apps/api/src/log.ts`。ラベルと、エラーの種類と、エラーの文を出す。原因（`cause`）を持つエラーは、原因の文だけを出し（Drizzle のエラーは、自分の文に SQL が入る。`paramsInErrors` を有効にしていると、DB に渡した値も入る）、持たないエラーは、自分の文を出す（設定の誤りを知らせる文など）。エラーが無いときは、ラベルだけ）に任せる。リクエストや定期実行の中で出た失敗は、`console.error(error)` で丸ごと出さず、`logFailure` を通す。
- **入力の間違い（400）の文は、サーバで作らない。** サーバは zod の message に、`apps/api/src/limits.ts` のコード（`NOTE_ERRORS`）を入れて返し、フック（`packages/rpc/src/features/notes/addNote.ts` の `ADD_NOTE_ERRORS`）が、コードを `t()` の文にする（`validationError`）。サーバの文は 1 つの言語にしかできず、英語の画面で出せないため。コードに無い 400 は、`rpcError` の汎用の文（HTTP の番号は出さない）になる。間違いは、欄ごとに全部まとめて返す（`apps/api/src/routes/schemas.ts` の `badInput` が `{ errors: [{ field: <欄の名前。欄に結び付かないものは null>, error: <コード> }] }` を返す。1 つのときも同じ形で、同じ欄の間違いは最初の 1 つだけ）。`validationError` は、コードを文にできたものを `FieldErrors`（`@app/rpc`。`errors` に `{ field, message }` の並び）にして投げる。画面は `useFormError` で、全部の欄のそばに出し、最初の欄にフォーカスを移す（下の「画面の共通の部品」）。
- **データの取得は TanStack Query だけ。** 取得は `useQuery` + モジュールの fetcher で、200 以外は `rpcError` で throw。書き込みは `useMutation` + `mutate(input, { onSuccess })`。invalidate は query key の隣に `invalidateXxx` を 1 つ置く。Hono RPC の応答は、返りうる status を全部分けて書くと、最後に `res` の型が `never` になり、`res.status` を読む行で型が落ちる。先に `const { status } = res` で取り出して比べる（見本の `deleteNote` の書き方）。
- **オフラインでは、読み込みも書き込みも、溜めずにすぐ失敗させる。** `packages/rpc/src/query.tsx` の `QueryClient` の既定は、`queries`・`mutations` とも `networkMode: 'always'`。TanStack Query の既定の `'online'` だと、オフラインのあいだ、読み込みも書き込みも止めて待ち（画面は「…しています」のまま、理由が出ない）、つながり直すと、溜まった書き込みを黙って流す（足す・消すが、あとから勝手に実行される）。`'always'` なら、すぐ失敗して「つながりませんでした…」が出て、つながり直しても流れない。確かめは、Playwright の `context.setOffline(true)`（通信を落とす `route.abort` ではなく）で、足す・消すがすぐ理由を出して終わること、`setOffline(false)` に戻しても流れないことを見る。
- **書き込みの失敗は、必ず画面に出る。** `packages/rpc/src/query.tsx` の `MutationCache` の `onError` が、失敗を `setWriteErrorHandler` に渡し（`apps/web/src/router.tsx` が `notify.error` を登録）、トーストで出す（登録が無いときは `console.error` に出し、黙って捨てない）。**画面の中（欄のそば・`ErrorText`・`ConfirmBox` の `error`）に、すでに理由を出している書き込みのフックだけ、`useMutation({ meta: INLINE_ERROR, … })` を付ける**（二重に出さない。見本の `useAddNote`・`useDeleteNote`）。新しい書き込みのフックは、何も付けなければ、画面の中に出さなくても、トーストで失敗が見える（握りつぶさない）。付けるなら、その画面で失敗が見えることを確かめる（サーバを止める・500 を返す・429 を返すで、全部の書き込みを失敗させて、理由が 1 つだけ出ることを見る）。
- **スマホアプリ（`apps/mobile`）は、`App.tsx` が `setWriteErrorHandler` に `Alert` を登録する。** `INLINE_ERROR` の付いていない書き込みの失敗は、アラートで出る。
- **ログインの外に出たときは、取得済みのデータを捨てる。** `apps/web/src/routes/_app.tsx` が `clearRpcCache` で捨てる（次にログインした人に、前の人のデータを見せないため）。
- **画面は、API を `@app/rpc` のフックからだけ呼ぶ。** `apps/web/src` で `@app/api`・`hono/client` を import すると ESLint が止める。`packages/rpc` は `@app/api` を型でしか読まない（`import type`。定数だけの `@app/api/limits` は可）。値で import すると ESLint が止める。
- **手元の番号は、`apps/api/src/limits.ts` の `WEB_PORT`（画面）と `API_PORT`（サーバ）の 1 箇所。** 画面とサーバの待ち受けの番号と、サーバの URL の既定（`packages/rpc` の `DEFAULT_API_URL`、`apps/api/src/origins.ts`）は、ここから決まる。番号をほかのファイルに書かない（同じ PC の別のアプリと重なったら、ここだけを変える）。Vite は `strictPort` つきで、番号が使われていると、黙ってずれずに止まる。サーバの URL は `DEFAULT_API_URL` と `configureRpc` の 1 箇所。
- **手元用の秘密を入れたファイルは、無ければ `pnpm dev` が作る。** git に入らないので、GitHub から取ってきた直後には無い。作るのは `tools/ensure-env.mjs`（`apps/api/package.json` の `dev:env`。中身は、乱数の秘密の値。`.env` のときは、画面の URL の `BETTER_AUTH_URL` も）。
- **画面の文言はコードに書かない。** `packages/i18n/src/locales/<ja|en>/<section>.ts` にキーを足して `t('section.key')` で引く（部品は `useTranslation()`、サーバで動かないモジュールは `@app/i18n` の `t`）。ja を足したら en も同じ形で足す（`en/index.ts` の `satisfies Shape<typeof ja>` で、形の食い違いは型で落ちる）。サーバで描くページの文言を直したら、`pnpm dev` を起こし直す（サーバ側が古い文言のままで、hydration の警告が一度出ることがある）。
- **言語は、サーバではリクエストの `Accept-Language`、ブラウザではサーバが出した `<html lang>` で決める。** サーバで描く所（`ssr: false` にしないページと、ルートの `head`）の文は、モジュールの `t`（`@app/i18n` の `t`）ではなく、`useTranslation()` か、`head` の `match.context.i18n` の `t` で引く（モジュールの `t` は、サーバでは常に ja になり、英語のブラウザで描き直すと食い違う）。共有の i18next（`@app/i18n` の `i18n`）の言語を、リクエストの途中で切り替えない（サーバは 1 つのプロセスで複数のリクエストを同時にさばくので、ほかのリクエストに別の言語が混ざる）。リクエストごとの言語は `i18nOfRequest`（`cloneInstance`）で作り、`apps/web/src/router.tsx` が `I18nextProvider` と router の context（`i18n`）で渡す。ブラウザは `apps/web/src/lib/i18n.ts` が `<html lang>` で始める。`Vary: Accept-Language` は `routes/__root.tsx` の `headers`。確かめるには、`pnpm dev` を動かして、`curl -H 'Accept-Language: en'` と `ja` の要求を交互に同時に 40 本ほど投げ、どの応答も自分の言語だけでできていることを見る。
- **画面の部品にはテスト ID（E2E 用の ID）を付ける。** 画面のいちばん外の要素と、押す・入力する部品に `data-testid`（`<画面>-<部品>`。小文字の英数字とハイフン。欄の `id` は、その欄の `data-testid` と同じ値で、`FormField` が決める。エラーは `<id>-error`、ヒントは `<id>-hint`）。押す・入力する部品に付け忘れると、ESLint の `local/test-ids` が止める（見る部品は `eslint.config.mjs` の `TEST_ID_PARTS`。shadcn などで部品を足したら、名前を足す。見ないのは、`components/ui/`・`routeTree.gen.ts`・`{...props}` で属性を渡している要素・`asChild` の要素）。
- **スマホ（`apps/mobile`）の部品にも、画面と同じ部品には、同じ値の `testID` を付ける**（例: ログインのメールアドレスの欄は、画面もスマホも `login-email`）。付け忘れは、画面と同じく `local/test-ids` が止める。押せる部品には、読み上げ用の `accessibilityLabel` も付ける（画面の文と同じ `t()` のキーから）。
- **ログインの画面（`components/login-form.tsx`）のテスト ID**: `login`・`login-email`・`login-password`・`login-password-toggle`（パスワードを見せる）・`login-password-hint`・`login-email-error`・`login-password-error`・`login-error`・`login-submit`・`login-sign-up`・`login-switch`・`login-google`・`login-github`・`login-options-error`。`login-submit` はログインのボタンで、`/login?mode=signup` では `login-sign-up`（アカウントを作る）に替わる。
- **サーバを呼ぶ画面は `ssr: false`。** `packages/rpc` の QueryClient は 1 つを使い回すので、サーバで描くと利用者の間でデータが混ざる。
- **画面は Tailwind のユーティリティだけ。** `globals.css` は shadcn の標準形に、幅の狭い画面（640px 未満）で押す部品を高さ 40px 以上にする規則・押せる部品の指のカーソル・リンクのフォーカスの輪・小さいボタン（`size="sm"`）と知らせの字を 14px にする規則・`animate-enter`・`tap-target` を足した形（大きさと動きの定義はここだけ）。`apps/web/src/components/ui/` と `routeTree.gen.ts` は生成物なので手で直さない。
- **shadcn の部品は、`yes n | pnpm --filter @app/web exec shadcn add <名前>` で足す。** すでにある部品（例: `dialog` が使う `button`）を上書きするかを聞かれ、AI が流すシェルでは、`--yes` を付けても答えを待って止まる。`< /dev/null` だけだと、聞かれたときに、部品を足さずに黙って終わる（終了コード 0）。`yes n |` で「いいえ」と答えると、足したい部品だけが増え、既存の部品は変わらない。足したあとは `git diff apps/web/package.json` を見る。新しい部品は、npm の `cn`（shadcn 製）を足して `import { cn } from "cn"` で読むので、`cn` が増えていたら、`pnpm --filter @app/web remove cn` で消し、足した部品の import を `@/lib/utils` の `cn` に直す（`cn` を 2 つにしない。`components/ui/` を手で直すのは、この import だけ）。
- **React のフックの規則は ESLint（`react-hooks`）が止める。** `apps/web/src` と `packages/rpc/src` で、条件の中でフックを呼ぶ・`useEffect` の依存を書き忘れる・`useEffect` の中で同期的に `setState` する、などは `pnpm lint` が落ちる。
- **ログインは better-auth。** 既定はメールアドレスとパスワード（`apps/api/src/auth.ts` の `emailAndPassword`。パスワードの長さは `apps/api/src/limits.ts`）。`createAuth(env)` は `container.ts` の `auth` に登録してあり（リクエストごとに 1 回だけ作る）、`requireUser` と `/api/auth/*` の道は、それを `c.var.di.get('auth')` で受け取る。Google と GitHub は、`GOOGLE_CLIENT_ID`・`GOOGLE_CLIENT_SECRET`・`GITHUB_CLIENT_ID`・`GITHUB_CLIENT_SECRET` が入っているときだけ出る（`socialProviders`。画面は `/api/sign-in-options` で出すボタンを決める）。画面のサインインの呼び出しと失敗の文言は `@app/rpc`（`useSignInForm`・`failureOf`）に任せ、失敗は better-auth のエラーのコードで見分ける（文では見分けない）。ログインの確認（`useSession`）の失敗の文は `sessionFailure` が出し、通信の失敗（サーバにつながらない）と、サーバが返したエラー（HTTP の番号つき）を分ける。ログインの Cookie の名前は `<プロジェクトの名前>.session_token`（`auth.ts` の `advanced.cookiePrefix`）で、同じ PC の別のアプリとぶつからない（`localhost` の Cookie は、番号が違っても共有されるため）。メールアドレスの持ち主の確認とパスワードの再設定は入っていない。ログインの試行の回数の制限は、入口のファイルが利用者の IP の入るヘッダーの名前（`CLIENT_IP_HEADER`）を渡したときに、公開したサーバで効く（`auth.ts` の `rateLimit`）。数えは DB の `rate_limit` の表（`apps/api/src/db/schema/auth.ts`）に持つ（メモリだと、公開先が要求を何台もの機械に振り分けたとき、機械ごとに別に数えて止まらない）。画面を開くたびに呼ばれる `/get-session` は数えない。新しい入口を足すときは、その公開先のヘッダーを渡す。
- **ログインの口（better-auth が HTTP に出す入り口）は、使うものだけ開ける。** better-auth は 30 本ほどの口を出すが、この見本が使うのは、登録・ログイン・ログアウト・ログインの確認（と、Google・GitHub でのログインの行き帰り）だけ。使わない口は、`apps/api/src/auth.ts` の `CLOSED_PATHS` を `disabledPaths` に渡して、404 にする（たとえば、ログインした人なら、だれでも別の Google・GitHub のアカウントを自分の利用者に足せる口 `/link-social` は、盗まれた 1 回のログインから居座る道になるため）。残す口は `e2e/web/auth-surface.spec.ts` の `KEPT`。その通し検証が、どの口も `KEPT` か `CLOSED_PATHS` のどちらか 1 つに入っていることと、閉じた口が、ログインした状態でも 404 になることを確かめる。口が要る機能（パスワードを変える・名前を変える・アカウントを消す・ほかのサービスとつなぐ）を足すときは、その口を `CLOSED_PATHS` から `KEPT` に移す。better-auth を上げて口が増えたら、`pnpm e2e:web` が落ちるので、使う口は `KEPT`、使わない口は `CLOSED_PATHS` に入れる（`CLOSED_PATHS` に入れる前に、アプリのコード（画面・フック・通し検証・道具）が呼んでいないことを、道（kebab-case）とメソッド名（camelCase）の両方で `grep` して確かめる）。`disabledPaths` は道の完全一致なので、道に `:` が入る `GET /reset-password/:token` は閉じられずに残る（再設定のメールを送る設定が無く、トークンが作られないので、どんなトークンでも、信頼する戻り先へ `?error=INVALID_TOKEN` を付けて返すだけで、信頼しない戻り先は 403 を返す）。
- **アカウントを消す機能を足すときは、パスワードの無い要求を断る。** better-auth は、既定のままだと、ログインして 1 日以内なら、パスワードなしの要求でもアカウントを消す（画面でパスワードを聞いても、サーバは聞かない）。`user.deleteUser.enabled` を `true` にして `/delete-user` を開けるときは、あわせて、`hooks.before` に `createAuthMiddleware` を渡し、`ctx.path === '/delete-user'` でパスワードが無ければ `APIError('BAD_REQUEST', { code: 'INVALID_PASSWORD', message: 'Invalid password' })` を投げる（短い例は `README.md` の「ログインを設定する」にある）。
- **スマホアプリ（`apps/mobile`）は画面と同じ `@app/rpc` のフックを使い、ログインも画面と同じ（better-auth の `@better-auth/expo`）。** `@app/api`・`hono/client` を import すると ESLint が止める（`await` していない Promise と React のフックの規則も、画面と同じに止める）。サーバの URL は `EXPO_PUBLIC_API_URL` で上書きし、色は `apps/mobile/lib/theme.ts` の `colors` 1 箇所に。テスト ID は、画面と同じ名前を `testID` に付ける。API を呼ぶときの Cookie は `App.tsx` の `configureRpc` が付ける。`app.json` の `scheme` と、サーバが信頼する `apps/api/src/origins.ts` の `MOBILE_ORIGIN` は同じ値にする。`lib/auth-client.ts` の `expoClient` の `cookiePrefix` は、`auth.ts` の `advanced.cookiePrefix` と同じ値にする（ずれると、ログインの Cookie がスマホに残らない）。ログインの外に出たときのキャッシュの破棄は、画面の切り替えと同じ描画の中で（`useLayoutEffect`）行う（`useEffect` だと、ログイン画面の取得が始まったあとに破棄して、取得が止まったままになる）。画面（`apps/web`）が使わないフック（`useNoteList`、`useSignInForm` の `error`・`canSubmit`・`signIn`・`signUp`）は、スマホアプリが使うので、消さない。
- **同じ式を 2 回書かない。** 画面の骨格は `components/center-screen.tsx`、失敗の表示は `components/error-text.tsx`。上限などの定数は `apps/api/src/limits.ts`（何も import しないファイル）に置き、サーバの zod と画面の `maxLength` が同じ値を使う。
- **失敗を握りつぶさない。** 空の `catch`、`if (error) return` だけの分岐、`void promise` の投げっぱなしは使わない（`apps/web/src` と `packages/rpc/src` は、`await` していない Promise を ESLint が止める）。`ErrorText` で見える形に出す。
- **秘密の値を書かない。** API トークン・秘密の値・公開した URL はコミットしない。DB などの ID は秘密ではないので、設定に書いてよい。
- **セキュリティのヘッダーは両側に。** サーバは `apps/api/src/securityHeaders.ts` と CORS（`apps/api/src/origins.ts`。`WEB_ORIGIN`・`BETTER_AUTH_URL` の origin・手元の `localhost` だけ）、画面は `apps/web/src/routes/__root.tsx` の `headers`（CSP は nonce つき）。新しい接続先を呼ぶときは CSP の `connect-src` に足す。別のオリジンの画面から、応答のヘッダー（ファイル名の `Content-Disposition` など）を読むには、`apps/api/src/index.ts` の `cors` の `exposeHeaders` に足す（足さないと、ブラウザは読めない）。

## 画面の共通の部品

画面（`apps/web/src`）を足すときは、次の部品を使う。画面ごとに書き直さない。見本は `components/notes.tsx`。

ログインの画面の見本は `components/login-form.tsx`。

- **書き込みの送信は `useOnce`（`lib/once.ts`）で包む**: `once((done) => mutate(入力, { onSettled: done }))`。TanStack Query の `isPending` は次の描画まで true にならず、素早い 2 回目の押下や Enter の連打は止められない。`ConfirmBox` は中で使っている。
- **送信ボタンは `SubmitButton`（`components/submit-button.tsx`）**: `pending` の間は、輪と `pendingLabel`（「…しています」）になる。`disabled` ではなく `aria-disabled` なので、フォーカスが外れない。サーバで描くページ（`ssr: false` にしないページ）では、動き出す前に押されて、ブラウザのふつうの送信（URL に `?` が付いて読み込み直され、入れた字が消える）にならないよう、画面が動き出すまで `disabled`（`lib/hydrated.ts` の `useHydrated`。`ssr: false` のページは、最初から押せる）。そのページの欄は、動き出す前に入れた字が残る形にする（React に値を持たせず、`name` を付けて、送るときに `FormData` から読む。値を持たせると、動き出した最初の再描画で、入れた字が空に戻る）。初めの値を入れてある複数行の欄（`<textarea defaultValue="…">`）は、React 19 が、動き出すときに、入れた字を初めの値で上書きするので、最初は空にして、動き出したあと、空のままなら初めの値を入れる。
- **欄は `FormField`（`components/form-field.tsx`）で包み、エラーは `useFormError`（`lib/form-error.ts`）で出す**: 必須の欄が空でも、送信は押せる。押すと、その欄のそばに理由が出て、`aria-invalid` が付き、フォーカスが移る（`errors.fail(欄, 文)`。欄が複数あって、空の欄が 2 つ以上のときは、`errors.failAll([{ field, message }, …])` で、全部の欄に出して、最初の欄にフォーカスする）。サーバの入力エラー（`FieldErrors`）も、同じに全部の欄に出る。欄に付かないエラーは `errors.formError`。入力が変わったら `errors.clear()`。長い文の欄は `components/ui/textarea.tsx`（shadcn の `Textarea`）を `FormField` の中に置く。
- **パスワード欄は `PasswordInput`（`components/password-input.tsx`）**: 見せる・隠すの切り替えつき。字数の決まりは、`FormField` の `hint` で、欄の下に先に書く。
- **成功の知らせは `notify.success`（`lib/notify.ts`）**: `toast` を直に呼ばない。`<AppToaster />`（`components/app-toaster.tsx`。幅 640px 未満は上、広い画面は右下）は `routes/__root.tsx` に 1 つ。`components/ui/sonner.tsx` は shadcn の生成物で、`next-themes` の `useTheme` を使うが、`ThemeProvider` は無いので、端末の明暗に従う（`lib/theme.ts` と合う）。
- **消す前の確かめは `ConfirmBox`（`components/confirm-box.tsx`）と `useDisclosure`（`lib/disclosure.ts`）**: 開くと「やめる」にフォーカスが入り、Escape で閉じ、閉じたら押したボタンにフォーカスが戻る。ボタンの `ref` は、状態とは別の組で返る（まとめて返すと、`react-hooks/refs` が止める）。消した行にはフォーカスが残らないので、見出し（`tabIndex={-1}`）に移す。
- **書きかけを捨てる前の確かめは `useDiscardGuard`（`lib/discard.ts`）と `DiscardConfirm`（`components/discard-confirm.tsx`。`ConfirmBox` に文言を渡すだけ。テスト ID は `ConfirmBox` と同じ `<testId>-confirm`・`-yes`・`-no`）**: 打った内容があるあいだ（`useMarkDirty`）は、「やめる」・Escape・ほかのページへ移る・ブラウザの戻る・再読み込みで、捨てる前に確かめる（再読み込みは、ブラウザの確かめ）。確かめを閉じたら、直前にいた欄にフォーカスが戻る（`useFieldFocus`）。見本は `components/notes.tsx` のメモの欄（`Textarea`。Enter は改行で、Cmd か Ctrl + Enter でも足せる）。
- **空の状態は `EmptyState`（`components/empty-state.tsx`）**: 1 行の説明だけ。枠・丸いアイコン・「…を書く」のようなボタンは付けない（欄が、すぐ上に見えているため）。次の操作が見えていないときだけ、ボタンを子に渡す。
- **読み込み中は骨組み（`RowsPlaceholder`。`components/skeleton.tsx`）**: 中身が出たときに位置が動かないよう、本物の 1 行と同じ高さにする。行の作りを変えたら、骨組みも合わせる。
- **タブの印とヘッダーの印は `lib/app-mark.ts` の `APP_MARK_HREF` の 1 か所**（`data:` の SVG。アプリ名の頭文字を、`MARK_COLOR` の四角に乗せた形）。`routes/__root.tsx` の `head` と、ヘッダーの `AppBrand`（`components/app-brand.tsx`。印とアプリ名）が使う。自分の印にするときは、ここだけを直す。
- **失敗と待ちの表示**: `ErrorText`（`components/error-text.tsx`。`role="alert"`）、取得の失敗は `LoadError`（再試行つき）、待ちは `Loading`（`components/center-screen.tsx`）。
- **キーは `pressed(event, 'Enter' | 'Escape')`（`lib/keys.ts`）で見る**: 日本語の変換を確定する Enter と、Safari の keyCode 229 では false になる。`event.key` を直に比べない。
- **画面ごとの題**: ルートの `head` に `titleMeta(match.context.i18n.t('…'))`（`lib/app-title.ts`。「<画面の名前> | <アプリ名>」）。データが要る題と 404 は `useDocumentTitle`（`lib/document-title.ts`）。画面を足したら、題も付ける。
- **幅の狭い画面と指**: `styles/globals.css` が、押す部品（`[data-slot='button']` と `[data-slot='input']`）を幅 640px 未満で高さ 40px 以上にし、押せる部品に指のカーソルを付け、リンクのフォーカスの輪をボタンと同じにする。日本語を語の途中で折らないよう、`<body>`（`routes/__root.tsx`）に `[word-break:auto-phrase]` を付ける。文の中のリンクは `TEXT_LINK`（`lib/text-link.ts`）。出る動きは `animate-enter`（動きを減らす設定では動かさない）。
- **ヘッダーと本文の幅は、`PAGE_WIDTH`（`lib/layout.ts`。768px の中央寄せ）の 1 か所。** ヘッダーの中身（`components/app-header.tsx`）と本文（`routes/_app.tsx` の `<main>`）が、同じ幅・同じ左右の余白（`px-4`）でそろう。幅を変えるときは、ここだけを直す。
- **画面を足す・直したら、幅 320 で測る。** 幅 320 で、`document.documentElement.scrollWidth - window.innerWidth` が 0 以下であることと、右端が `clientWidth` を超える要素（読み上げ専用の `sr-only` と、固定の置き場所を除く）が 0 であることを、全部の画面（エラーや確かめの枠を出した形も）で測る（横スクロールが 0 でも、画面の外へはみ出している要素があることがある）。長い文を入れるボタンは、固定の高さにせず（`h-auto min-h-11`）、文を折り返せる形（`whitespace-normal`）にする。`grid` の列は、`grid-cols-1` で決める（決めないと、列が中身の幅に合わせて広がり、カードが画面の外へ出る）。ヘッダーに押す部品を足すときは、幅 640px 未満（`sm` 未満）では絵だけにする（`max-sm:size-10 max-sm:px-0`。文字は `max-sm:sr-only`）。

## AI っぽい見た目を、避ける

見本の画面は、「それを作れる、と見せるためだけにある飾り」を付けない作りにしてある。画面を足す・直すときも、次を守る。色・動き・枠は、状態か、大事さの順を伝えるためにだけ使う。

- **飾りの効果を使わない。** 飾りのためのグラデーション・すりガラス・光るぼかし・スクロールに合わせた視差・動く枠線・点滅は、付けない。動きは、状態が変わったことを伝えるときだけ（`animate-enter`、読み込み中の輪と骨組み）。
- **色は無彩色のまま、ブランドの色は 1 つまで。** 紫・藍（インディゴ・バイオレット）を、既定の主の色にしない。紫を避けた代わりに、生成り色の紙のような背景・明朝やセリフ体の見出し・テラコッタやセージ色の差し色に寄せることもしない。見た目は、実際の使われ方と、扱う問題に合わせて決める。
- **見出しの上に、小さな飾りのラベルを置かない。** 小さい・大文字・字間の広い・等幅の字の番号やタグ（「01 — …」のようなもの）は、見出しだけで伝わるなら要らない。等幅の字は、本物の端末の出力と、通し番号にだけ使う。
- **見出し・ボタン・ナビ・箇条書きの頭に、絵文字を使わない。** アイコンは、線の太さのそろった 1 種類のセット（Lucide）から、意味があるときだけ使う。
- **状態の印は、ふつうでない状態にだけ付ける。** 変わらない状態に、点滅する点や「ACTIVE」「LIVE」「SYNCED」のような印を付けない。印は、切れた・エラー・同期中（残り 3 件）のようなときだけ。
- **カードの中にカードを入れない。** 同じ大きさのカードを何枚も並べず、色つきの爪やタブも付けない。余白・区切りの線・字の大きさの差で分け、主の作業の場所を大きく、細かい話は小さくする。
- **画面の文は、使う人の作業について書く。** 作りの話（使っている技術や仕組み）・サーバの状態や HTTP の番号・DB の項目の名前・売り文句（「高める」「解き放つ」「シームレス」「直感的」「次世代」など）は書かない。見出しは「プロジェクト」「開いているタスク」のように、具体的な名詞にする。
- **ボタンと同じことを言う説明を、横に置かない。** 「ログインしてはじめましょう」を、ログインのボタンの上に置かない。押せないボタンに、操作の指示を書かない。

## 見本（メモ）を自分の機能に置き換えるとき、触る所

見本のメモは、次のファイルに散らばっている。ログインと `apps/api/src/scope.ts`・`apps/api/src/routes/health.ts`・`e2e/web/auth-surface.spec.ts` は、見本ではないので残す。

- 表: `apps/api/src/db/schema/notes.ts`、`apps/api/src/db/relations.ts` の `notes`（直したら `pnpm db:generate`。まだ公開していなければ、`apps/api/migrations/` を消して `pnpm db:generate` で作り直してよい。手元の DB も、まっさらに戻す（DB の節に戻し方がある。古い migration が当たったままだと、新しい migration が落ちる）。公開したあとは、古い migration は消さず、新しく足す）
- サーバ: `apps/api/src/models/note.ts`・`apps/api/src/resources/note.ts`・`apps/api/src/routes/notes.ts`、`apps/api/src/container.ts` の `notes`、`apps/api/src/index.ts` の `.route('/api/notes', …)`、`apps/api/src/limits.ts` の `NOTE_BODY_MAX`・`NOTE_ERRORS`
- フック: `packages/rpc/src/features/notes/`、`packages/rpc/src/index.ts` の export
- 画面: `apps/web/src/components/notes.tsx`、`apps/web/src/routes/_app/index.tsx`（`<Notes />` を置く所と、`head` の題）、`e2e/web/notes.spec.ts`、`e2e/web/guard.spec.ts`（中で `/api/notes` が 401 を返すことを見ているので、`/api/notes` を、自分の API の道に書きかえる）
- スマホ: `apps/mobile/components/notes.tsx`、`apps/mobile/App.tsx` の `<Notes />`、`apps/mobile/.maestro/notes.yaml`
- 文言: `packages/i18n/src/locales/ja/notes.ts`・`packages/i18n/src/locales/en/notes.ts`（と、それぞれの `index.ts` の `notes`）、`packages/i18n/src/locales/ja/rpc.ts`・`packages/i18n/src/locales/en/rpc.ts` の `noteNotFound` と `actions` のメモの分、`packages/i18n/src/locales/ja/home.ts`・`packages/i18n/src/locales/en/home.ts` の `description`（検索や共有に出る、アプリの説明）
- 文書: `README.md` の「入っているもの」「できること」「作り足すとき」、この `CLAUDE.md` のメモの言及

## 動きの確かめ（E2E）

- **単体テストは書かない。動きを足した・変えたら、その動きを通す E2E を、足す・直す。** 画面は `e2e/web/`（Playwright。`pnpm e2e:web`）。見本は、`notes.spec.ts`（アカウントを作る → ログインし直す → メモを足す → 消す）と、`guard.spec.ts`（ログインしていない人は、守られたページも API も開けない。ログインが要るルートを足したら、ここに、ログインなしで 401 になることを足す）と、`auth-surface.spec.ts`（ログインの口が、残す口か閉じた口のどちらかに入っている。閉じた口は、ログインした状態でも 404。口が増えたら落ちる）。
- **スマホ（`apps/mobile`）は、`apps/mobile/.maestro/`（Maestro。`pnpm e2e:mobile`）。** 見本は `notes.yaml`（アカウントを作る → メモを足す → 消す）。Maestro と iOS シミュレータと Expo Go を用意し、`pnpm dev` と `pnpm dev:mobile` を起こしてから流す。部品は `id:`（`testID`）で探し、待ちは `extendedWaitUntil`。文言で探すのは、iOS の「パスワードを保存しますか?」の確認を閉じる 1 か所だけ（OS の画面には `testID` を付けられない）。開き方は `notes.yaml` の先頭（Expo Go で開発サーバの URL を `openLink` で開く）。
- **E2E は、ID で部品を探し、文言で探さない**（言語や言い回しで壊れるため）。画面は `getByTestId`。待ちは、決まった秒数でなく、画面の状態で（`expect(…).toBeVisible()`）。
- **確かめのデータは、でたらめな名前で作る。** アカウントを消す機能は無いので、E2E で作ったアカウントは、手元の DB に残る（メモは、E2E の中で消す）。
- **`pnpm e2e:web` は、サーバ（`pnpm --filter @app/api dev`）と画面（`pnpm --filter @app/web dev`）が、もう起きていれば、それを使い、無ければ起こす**（番号は `apps/api/src/limits.ts`。ほかのアプリが同じ番号を使っていると、そちらに繋がる）。ブラウザの本体が無いときは `node_modules/.bin/playwright install chromium`。**E2E は、時間がかかるので、push の前の確かめと CI では流さない。**

## 確かめる

```bash
pnpm check           # 型・ESLint（警告でも落ちる）・Prettier をまとめて
pnpm check:routes    # 画面をビルドし、routeTree.gen.ts がずれていないか
pnpm score           # コードの点数（目安）。簡潔さ・重複・要所の決まり・型と lint の 4 項目（合格点 80）。--json で機械向け
pnpm e2e:web         # 画面の E2E。動きを足した・変えたときに流す（時間がかかる）
pnpm e2e:mobile      # スマホの E2E（Maestro などが要る）
```

`pnpm score` は、コードの点数を、AI を使わず、道具と数字で測る（何度流しても同じ点が出る）。AI がコードの点を付けるときは、`pnpm score --json` を流して、その結果をそのまま使う。項目の文・合格点・式（`apps/api/src/limits.ts` の `SCORE_ITEMS`・`SCORE_TARGET`・`scoreOf`）と `tools/score.mjs` は、採点の共通の基準なので、変えない。

開発中の確かめは、手元の husky がする。コミットの前は typecheck と、staged のファイルの eslint / prettier、API キーやシークレットの値の混入、schema（`apps/api/src/db/schema/`）を変えたのに migration を作って add していないことを止める。push の前は、CI と同じ `pnpm check` を流し、画面か packages か `pnpm-lock.yaml` を触ったときだけ `pnpm check:routes` を流す。比べる先のブランチ（`origin/HEAD` か `origin/main`）が無いとき（最初の push など）は、触ったかを見ずに、全部流す。

GitHub の CI は `main` に入ったときだけ回る（GitHub Actions の無料の枠を、開発中の push や pull request で使わないため）。
