# my-app

（このアプリが何をするものかを、ここに 1 行で書きます）

## 手元で動かす

用意するもの: Node.js 26 以上と、pnpm（`npm install -g pnpm`）。

```bash
pnpm install
pnpm dev
```

- 画面: http://localhost:3000 （番号は `apps/api/src/limits.ts` の `WEB_PORT`。ログインの画面が出ます。はじめてのときは、ボタンの下の「アカウントを作る」のリンクを押してから、メールアドレスとパスワードを入れて、「アカウントを作る」のボタンを押すと、入れます）
- 止めるときは、`pnpm dev` を動かしているターミナルで Ctrl+C を押します
- GitHub から取ってきたあとも、この 2 行で動きます。手元用の秘密の値を入れたファイルは git に入らず、取ってきた直後には無いので、無ければ `pnpm dev` が作ります（公開先の節の「手元で動かすとき」）
- 同じ PC の別のアプリと番号が重なるときは、`apps/api/src/limits.ts` の `WEB_PORT`（画面）と `API_PORT`（サーバ）を変えます。画面とサーバの番号と、サーバの URL の既定は、この 2 つから決まります。使われている番号のときは、黙ってずれずに、分かる文を出して止まります
- [cloudflare] `pnpm dev` は、画面が先に起き、サーバ（API）は、手元の DB の用意のあとに起きます。サーバが起きたかは、`http://localhost:<API_PORT の番号>/api/health` が 200 を返すまで待って見ます（それまで、画面からサーバを呼んでも、つながりません）
- [server] `pnpm dev` は、画面が先に起き、サーバ（API）は、手元の DB の用意のあとに起きます。サーバが起きたかは、`http://localhost:<WEB_PORT の番号>/api/health`（画面と同じ場所）が 200 を返すまで待って見ます（それまで、画面からサーバを呼んでも、つながりません）
- [server] 例外が 1 つあります。`.env` の `BETTER_AUTH_URL` に書いてある番号は、`limits.ts` を読まないので、`WEB_PORT` を変えても自動では変わりません。何がずれるかと、合わせ方は、下の「手元で動かすとき」にあります
- [db-postgres-pglite] DB の手元での動き方は、下の「DB」の節の「手元の DB」にあります。手元の PostgreSQL が使う 54320 番も、同じ PC の別のアプリと重なると、`pnpm dev` が `EADDRINUSE` で止まります。変え方も、そこにあります
- [aws] DB の手元での動き方は、下の「AWS に公開する」の節の「手元の DB（Floci の RDS）」にあります。Docker（Docker Desktop など）が要ります。初回の `pnpm dev` は、Floci と AWS の部品を用意するので、2〜3 分かかります
- [cloudflare-sqlite] DB の手元での動き方は、下の「Cloudflare の DB（D1）」の節の「手元の DB」にあります
- [node-sqlite] DB の手元での動き方は、下の「Node.js のサーバで公開する」の節の「Node.js のサーバでの DB」にあります
- スマホアプリ（Expo）: 別のターミナルで `pnpm dev:mobile`。表示された QR を Expo Go で読みます。サーバの URL・scheme・Google と GitHub のログインの注意は `apps/mobile/README.md` にあります

## よく使うコマンド

| コマンド            | すること                                                      |
| ------------------- | ------------------------------------------------------------- |
| `pnpm dev`          | サーバと画面（と手元の DB）を動かす                           |
| `pnpm dev:api`      | サーバだけ動かす                                              |
| `pnpm dev:web`      | 画面だけ動かす                                                |
| `pnpm dev:mobile`   | スマホアプリを動かす（Expo）                                  |
| `pnpm check`        | 型・決まり（ESLint は警告でも落ちる）・書式をまとめて確かめる |
| `pnpm check:routes` | 画面をビルドし、`routeTree.gen.ts` がずれていないか確かめる   |
| `pnpm routes`       | 画面をビルドして、`routeTree.gen.ts` を作り直す               |
| `pnpm score`        | コードの点数（目安。4 項目・合格点 80。`--json` で機械向け）  |
| `pnpm deploy:ready` | 公開までに人がすること（秘密の登録など）の、済みとまだを見る  |
| `pnpm g`            | 生成のコマンド（`pnpm g crud` で、表から画面までを足す）      |
| `pnpm g plan`       | 何を作るかを渡す紙（`docs/plan.md`）を書く                    |
| `pnpm e2e:web`      | 画面の E2E を流す（Playwright。動きを足した・変えたときに）   |
| `pnpm e2e:mobile`   | スマホの E2E を流す（Maestro などが要る）                     |
| `pnpm lint:fix`     | 直せる決まりの違反を直す                                      |
| `pnpm format`       | 書式を整える                                                  |
| `pnpm db:generate`  | 表の定義から migration を作る                                 |
| `pnpm db:studio`    | 手元の DB の中身を、ブラウザの Drizzle Studio で見る          |

## AI に任せるとき

このフォルダを、AI の道具（Claude Code・Codex など）で開いて、作りたいものを、ふつうの言葉で伝えます。AI が毎回読むのは `AGENTS.md`（短い決まり。`CLAUDE.md` は、それを取り込む 1 行です）で、くわしい決まりは `docs/rules.md` にあり、AI は、触る所の節を読んで進めます。

AI が変えたあとは、`pnpm check`・`pnpm score` で確かめられます。コミットと push の前の確かめ（husky）も、型・lint・書式の誤りを止めます。単体テストは、入れていません。動きは、アプリを実際に動かして（E2E で）確かめます（下の「動きの確かめ（E2E）」）。

**何を作るかを渡して、公開まで任せる**: アプリを作ったあと、`pnpm g plan "<何を作るか>" [--figma <URL>]` を流すと、一番上に `docs/plan.md`（作るもの・デザインの URL・このアプリの土台・AI が埋める空の節）ができます。土台（公開先・DB・ログインの形など）は、アプリのファイルから見分けて書き、見分けられないものは「分からない」と書きます。`docs/plan.md` がもうあるときは、何も書かずに止まります（置きかえるなら、消してから流し直します）。AI に、`docs/plan.md` と `docs/playbook.md` を読んで進めるよう頼むと、AI は、計画を書き、`pnpm deploy:ready` の「まだ」を `docs/plan.md` の「人がすること」に出し、作り、確かめ、公開して、報告します。人にしかできないこと（公開先のアカウント・トークン・ドメインなど）は、人がします。

## できること

- メールアドレスとパスワードで、アカウントを作ってログインできます（Google と GitHub は、設定を入れたときだけボタンが出ます。下の「ログインを設定する」）
- ログインした人が、自分のメモを足したり消したりできます（見本です。ここから作り足します。下の「作り足すとき」）
- 画面は、二度押しで 2 回送らない・送信中の待ちの表示・欄のそばのエラー（全部の欄に、まとめて）・成功の知らせ・消す前の確かめ・書きかけを捨てる前の確かめ・読み込み中の骨組み・空の状態を、共通の部品でそろえてあります（下の「画面の共通の部品」）
- 画面の文言は日本語と英語で、ブラウザの言語に合わせます
- 失敗の文には、HTTP の番号やサーバのログのことを書きません（使う人むけの言葉にしてあります）。手がかりは、ブラウザの開発者ツールの「ネットワーク」と、`pnpm dev` の画面のサーバのログにあります
- スマホアプリ（Expo）からも、同じログインとメモが使えます

## テンプレートについて

ここから下は、このアプリのもとになったテンプレート（create-hono-tanstack-start）の説明です。構成・決まり・作り足し方・公開の手順が書いてあります。アプリに合わせて、書き換えてかまいません。

TanStack Start と Hono RPC で作るアプリのテンプレートです。ログイン（better-auth）と DB（Drizzle）が入っていて、ログインした人が自分のメモを足したり消したりできます。サーバの返す形を変えると、画面側の補完と型チェックもそのまま追いつきます。

## 入っているもの

| 場所                              | 中身                                                                         |
| --------------------------------- | ---------------------------------------------------------------------------- |
| `apps/api`                        | サーバ。Hono + Drizzle + better-auth。どの公開先でも同じコード               |
| `apps/web`                        | 画面。TanStack Start + Tailwind CSS v4 + shadcn/ui（白黒の既定色）           |
| `apps/mobile`                     | スマホアプリ（Expo）。画面と同じフック・文言・ログイン                       |
| `e2e/web`                         | 画面の E2E（Playwright。`pnpm e2e:web`）                                     |
| `packages/rpc`                    | サーバを呼ぶ共通の入口。Hono RPC のクライアントと TanStack Query のフック    |
| `packages/i18n`                   | 画面の文言（日本語と英語）。英語のキーが足りないと型チェックで落ちる         |
| `tools/ts-diagnostic-filter`      | Hono RPC の深い型で出る見かけのエラー（TS2589）を、エディタからだけ外す      |
| `tools/ensure-env.mjs`            | 手元用の秘密のファイル（git に入らない）が無ければ、`pnpm dev` の前に作る    |
| `.vscode/`                        | 保存したときの整形と ESLint、フォルダを開くと走る型チェックの watch          |
| `AGENTS.md` / `docs/rules.md`     | AI が毎回読む短い決まりと、触る所ごとの決まり（`CLAUDE.md` は 1 行）         |
| `@hono/cli`                       | `hono` コマンド（Cloudflare だけ。下の「サーバを起こさずに確かめる」）       |
| ESLint / Prettier / husky / turbo | 手元の確かめ（下）                                                           |
| `.github/workflows/ci.yml`        | `main` に入ったときだけ回る（GitHub Actions の無料の枠を、開発中に使わない） |

部品の登録は `apps/api/src/container.ts`（InferDI）、画面の色は端末のライト / ダークに合わせます。

スマホアプリの詳しいことは `apps/mobile/README.md` です。

**コミットと push の前の確かめ**（husky）: コミットの前は、型・staged のファイルの ESLint と Prettier（コメント・API と画面の境目も）・API キーや秘密の値の混入・schema（`apps/api/src/db/schema/`）を変えたのに migration を作って add していないこと、を止めます。push の前は、CI と同じ `pnpm check` を流し、画面か `packages` か `pnpm-lock.yaml` を触ったときだけ `pnpm check:routes` も流します（比べる先のブランチ〔`origin/HEAD` か `origin/main`〕が無い、最初の push などは、触ったかを見ずに全部）。

## ログインを設定する

ログインは [better-auth](https://www.better-auth.com/)（`apps/api/src/auth.ts`）です。設定なしで、メールアドレスとパスワードでアカウントを作って入れます。Google と GitHub は、サーバに設定を入れたものだけが、ログインの画面にボタンとして出ます（画面は `/api/sign-in-options` で、出すボタンを決めます）。

**メールアドレスとパスワード**: アカウントの作り方は、上の「手元で動かす」のとおりです（次からは、メールアドレスとパスワードを入れて「ログイン」を押します）。パスワードの長さは `apps/api/src/limits.ts` の `PASSWORD_MIN`（8 字）と `PASSWORD_MAX`（128 字）で、サーバと入力欄が同じ値を使います。

- メールアドレスの持ち主の確認（確認メール）と、パスワードの再設定は、入っていません（メールを送るサービスが要るため）。足すときは、better-auth の `emailVerification` と、`emailAndPassword` の `sendResetPassword` を使います
- メールアドレスを持っていれば、誰でも登録できます。同じメールアドレスでは、2 度アカウントを作れません
- ログインの Cookie の名前は `<プロジェクトの名前>.session_token`（`auth.ts` の `advanced.cookiePrefix`）です。`localhost` の Cookie は、番号が違っても共有されるので、同じ PC の別のアプリとぶつからないようにしてあります
- 総当たりへの守りは、ログインの試行の回数の制限（better-auth のもの。利用者の IP ごとに、ログインとアカウント作成は 10 秒に 3 回まで。`/get-session` は数えない）と、パスワードの計算の重さだけです。数えは DB の `rate_limit` の表（`apps/api/src/db/schema/auth.ts`。利用者の IP アドレスが入り、古い行は better-auth が消す）に持つので、公開先が要求を何台もの機械に振り分けても、同じ数を見ます（メモリだと、機械ごとに別に数えて止まらない）
- 回数の制限は、入口のファイルが IP の入るヘッダーの名前（`CLIENT_IP_HEADER`）を渡していれば、公開したサーバ（`BETTER_AUTH_URL` が `localhost` でないもの）で必ず効き、手元では効きません（`auth.ts` の `rateLimit`）。渡していなければ、better-auth の既定のとおり、`NODE_ENV` が `production` のときだけ効き、IP は `X-Forwarded-For` から読みます（値が 1 つのときだけ信頼するので、中継が複数だと、全員で 1 つの数えになります）。公開先ごとの姿は、公開先の節にあります
- スマホアプリ（Expo）も、同じログインです（`apps/mobile/README.md`）

**Google でログイン**:

1. Google Cloud の「API とサービス」→「認証情報」で、OAuth クライアント ID（ウェブアプリケーション）を作ります。承認済みのリダイレクト URI は `<サーバの URL>/api/auth/callback/google` です（手元の URL は、公開先の節の「手元で動かすとき」にあります）
2. 出たクライアント ID とクライアントシークレットを、`GOOGLE_CLIENT_ID` と `GOOGLE_CLIENT_SECRET` に入れます

**GitHub でログイン**:

1. GitHub の Settings → Developer settings → OAuth Apps で、OAuth App を作ります。Authorization callback URL は `<サーバの URL>/api/auth/callback/github` です（手元の URL は、公開先の節の「手元で動かすとき」にあります）
2. 出た Client ID と Client secret を、`GITHUB_CLIENT_ID` と `GITHUB_CLIENT_SECRET` に入れます

どちらも、値を入れてサーバを起こし直すと、ボタンが出ます。

**ログインの口**: better-auth が HTTP に出す 30 本ほどの入り口のうち、この見本の画面が使うのは、登録・ログイン・ログアウト・ログインの確認（と、Google・GitHub でのログインの行き帰り）だけです。使わない口は、`auth.ts` の `CLOSED_PATHS` を better-auth の `disabledPaths` に渡して閉じてあり、404 を返します。開けたままにすると、たとえば、ログインした人ならだれでも別の Google・GitHub のアカウントを自分の利用者に足せる口（`/link-social`）が、盗まれた 1 回のログインから居座る道になるためです。

- 残す口は、通し検証 `e2e/web/auth-surface.spec.ts` の `KEPT` です。この通し検証は、どの口も `KEPT` か `CLOSED_PATHS` のどちらか 1 つに入っていることと、閉じた口が、ログインした状態でも 404 になることを確かめます（better-auth を上げて口が増えると、`pnpm e2e:web` が落ちます）
- パスワードを変える・名前を変える・アカウントを消す・ほかのサービスとつなぐ機能を足すときは、その口を `CLOSED_PATHS` から `KEPT` に移します
- スマホアプリ（Expo）の Google・GitHub でのログインのために、`/expo-authorization-proxy` も残してあります
- `GET /reset-password/:token` だけは、閉じていません（`disabledPaths` は道の完全一致で、道に `:` が入る口は閉じられないため）。再設定のメールを送る設定が無く、トークンは作られないので、どんなトークンでも、信頼する戻り先へ `?error=INVALID_TOKEN` を付けて返すだけです（信頼しない戻り先は 403 です）

**アカウントを消す機能を足すとき**: better-auth の既定のままだと、ログインして 1 日以内なら、パスワードなしの要求でもアカウントが消えます（画面でパスワードを聞いても、サーバは聞きません）。`user.deleteUser.enabled` を `true` にして `/delete-user` を開けるときは、あわせて、`hooks.before` で、パスワードの無い要求を断ります。例（`apps/api/src/auth.ts` に足し、`betterAuth({ … })` の `hooks: { before: requirePasswordToDelete }` に渡す）:

```ts
import { APIError, createAuthMiddleware } from 'better-auth/api'

const requirePasswordToDelete = createAuthMiddleware(async (ctx) => {
  if (ctx.path === '/delete-user' && !ctx.body?.password)
    throw new APIError('BAD_REQUEST', { code: 'INVALID_PASSWORD', message: 'Invalid password' })
})
```

**登録を絞るとき**（最初の 1 人だけ・招待した人だけ、など）: 断るのは `apps/api/src/auth.ts` です。メールアドレスとパスワードの登録（`/sign-up/email`）を、`hooks.before` で断ります。例（最初の 1 人だけ。`apps/api/src/auth.ts` に足し、`betterAuth({ … })` の `hooks: { before: closeSignUp(env) }` に渡す）:

```ts
import { APIError, createAuthMiddleware } from 'better-auth/api'

const closeSignUp = (env: Bindings) =>
  createAuthMiddleware(async (ctx) => {
    if (ctx.path !== '/sign-up/email') return
    if (await env.db.query.user.findFirst({ columns: { id: true } }))
      throw new APIError('FORBIDDEN', { message: 'Sign-up is closed' })
  })
```

- **1 人でも居るときは、どのメールアドレスでも、同じ断りを返します。** 上の例は、メールアドレスを見ずに断るので、持ち主と同じメールアドレスでも、別のメールアドレスでも、不正な形でも、同じ 403 と同じ本文です。ユーザーを作る直前に断る `databaseHooks.user.create.before` で絞ると、同じメールアドレスだけが別の断り（422 の `USER_ALREADY_EXISTS…`）になり、持ち主のメールアドレスかどうかが、外から分かってしまいます
- `hooks.before` は 1 つしか渡せません。上の「アカウントを消す機能」の例と一緒に使うときは、1 つのミドルウェアの中で、`ctx.path` で分けます
- 公開したら、すぐ自分が最初の 1 人になります（先に別の人が登録すると、その人が持ち主になります）。Google・GitHub のログインの設定を入れたときは、そのボタンから作られる利用者は、この断りを通らないので、絞るなら `databaseHooks.user.create.before` でも同じ判定をします
- **通し検証は、そのままでは落ちます。** `e2e/web/shared.ts` の `signUp` が、毎回新しいメールアドレスで登録する前提なので、1 人目のあとの登録（`pnpm g crud` が出した通し検証など）が断られ、開発用の DB に別のアカウントがあっても、登録もログインもできません。次の 2 つを直します
- 1 つ目: `signUp` を、決まったアカウントで登録し、断られたら、同じアカウントでログインする形にします（`auth-surface.spec.ts` と、ログインの流れを確かめる `notes.spec.ts` の登録も、同じ形にします。`notes.spec.ts` は、メモを外すときも、メモの所だけ置きかえて残します）
- 2 つ目: 通し検証の DB を、開発用の DB と分けて、流すたびにまっさらに起こします。分け方は、公開先と DB ごとに違います
- [node-sqlite] 2 つ目の、Node.js + SQLite での形: `apps/api/src/dev.ts` と `apps/api/drizzle.config.ts` が、環境変数 `DB_FILE` があればそのファイルを使うようにし、`e2e/web/playwright.config.ts` の API の `webServer` を、`command: 'node ../../tools/reset-e2e-db.mjs && pnpm --filter @app/api dev'`・`env: { DB_FILE: 'file:../../data/e2e.db' }`・`reuseExistingServer: false` にします（動いている開発サーバを使い回しません。`pnpm dev` を動かしたままだと、ポートが使われていて、`pnpm e2e:web` が止まります）。`tools/reset-e2e-db.mjs` は、`data/e2e.db`（と `-wal`・`-shm`・`-journal`）を消すだけです

サーバが読む値:

| 名前                                        | 意味                                                        |
| ------------------------------------------- | ----------------------------------------------------------- |
| `BETTER_AUTH_SECRET`                        | ログインの情報を守る秘密の値。32 文字以上のでたらめな文字列 |
| `BETTER_AUTH_URL`                           | サーバの URL。入れないと、手元の `localhost`（`API_PORT`）  |
| `WEB_ORIGIN`                                | 画面の URL。画面とサーバが別の場所にあるときに入れる        |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google でログインするときの値                               |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | GitHub でログインするときの値                               |
| `CLIENT_IP_HEADER`                          | 利用者の IP が入るヘッダーの名前（回数の制限に使う）        |

`BETTER_AUTH_SECRET` は必須です。秘密の値を作るコマンド: `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`

## 作り足すとき

見本のメモを自分の機能に置き換えるときに触るファイルは、下の「見本（メモ）を自分の機能に置き換えるとき、触る所」にあります。

**一覧・足す・直す・消すを、まとめて足す**: `pnpm g crud <名前> <項目>:<型> …` を流すと、表（Drizzle）・migration・model・resource・route・フック・画面・E2E を、見本のメモと同じ形で出します（例: `pnpm g crud post title:string body:text done:boolean count:integer`。画面は `/posts`）。`pnpm g` だけで使い方が出ます。道具の本体は、このアプリの中でなく、`create-hono-tanstack-start` のパッケージの中にあります。アプリに入っているのは、`package.json` の `g` のスクリプト（`create-hono-tanstack-start g --lang ja` のように、アプリを作ったときの言語が付いています）と、`devDependencies` の `create-hono-tanstack-start`（作ったときの版が、`^` なしで書いてあります）の 2 行だけです。道具の文（作ったファイルの一覧・次にすること・止まるわけ）は、`g` に付いた言語で出ます。`pnpm g crud … --lang en` のように、あとに付けたほうを使います。出す通し検証の題だけは、アプリのコードに入るので、`--lang` に関わらず、`g` に付いた言語（アプリを作ったときの言語）で出ます。道具の版を上げると、出すコードの形が変わることがあります（出した分は、変わりません）。

- 名前は、単数形の英語で、小文字ではじまる camelCase（`post`・`blogPost`）。複数形は規則（`s`・`ies`・`es`）で作り、合わないときは `--plural <複数形>` で渡します。表の名前は snake_case の複数形、URL は kebab-case の複数形（`/api/blog-posts`・`/blog-posts`）です
- 型は 5 つ: `string`（1 行の文字。200 字まで）・`text`（長い文字。5000 字まで）・`integer`（整数。範囲は、32 ビット整数の全部〔-2147483648 から 2147483647〕で出ます。狭めるなら、`apps/api/src/limits.ts` の `<名前>_<項目>_MIN`・`_MAX`〔例: `POST_COUNT_MIN`〕を直し、画面の確かめ〔`apps/web/src/components/<名前>-fields.tsx` の `problemsOf…`〕にも、範囲の確かめを足します）・`date`（日付。`2026-01-31` の形の文字。入力欄は `type="date"` で、足すときの初めは空。一覧には、値のまま出します）・`boolean`（はい・いいえ。初めは いいえ）。ほかの型は、出たコードを直します
- 型の後ろに `?` を付けると、任意の項目です（`'body:text?'`。`?` は、シェルが先に読むので、`'…'` で囲みます）。`boolean` には付けられません（初めが いいえ で、空にならないため）。任意の項目は、DB が null を許し、空の文字は null になり（`string`・`text` はサーバが、`integer`・`date` は画面が、null にします）、画面が、空欄を確かめず、一覧が、空なら項目ごと出しません（出す通し検証が、空のまま足す・入れて直す・空に戻す、を通します）。付けない項目は必須で、必須の項目が 1 つ以上要ります
- 最後に、画面のルートの一覧（`apps/web/src/routeTree.gen.ts`）を作り直すため、画面のビルド（`pnpm routes`）を流します（時間がかかります。うまくいったときは、ビルドの出力を出さず、失敗したときだけ、そのまま出します。作ったファイルの一覧と、次にすることは、出力の最後に出ます）
- `--no-migrate` を付けると、migration を作りません。出た表を直してから、自分で `pnpm db:generate` を流すときに使います（先に作ると、直したあとに migration が 2 つになります）。終わりの案内にも、そう出ます
- どの行も、作った人のものです。一覧・直す・消すは自分のものだけで、ほかの人のものは、あることを知らせずに 404 を返します（見本と同じ）
- 書くファイルと、足す場所を、先に全部確かめます。同じ名前のファイルがある・足す場所が見つからない（見本を大きく変えたあとなど）・名前や型が使えないときは、何も書かずに、わけと、手で足すものを出して止まります。同じ名前のファイルが原因なら（よくあるのは、先に作っておいた空のページ `apps/web/src/routes/_app/<複数形>.tsx`）、置きかえるなら、そのファイルを消してから、流し直します（上書きするオプションは、ありません）
- 出ないもの: ヘッダーのナビへのリンク。文言は、名前と項目の名前をそのまま使った仮の文なので、`packages/i18n/src/locales/ja/<複数形>.ts` と `en/<複数形>.ts` を直します
- 画面は、`/<複数形>`（`post` なら `/posts`）に出て、ホーム（`/`）には出ません。ページが 1 つだけのアプリにするなら、`apps/web/src/routes/_app/index.tsx`（見本のホーム）の中身を、そのページの中身に置きかえ（`createFileRoute('/_app/')` と `data-testid="home-page"` は残します。ログインの確かめが見ます）、`<複数形>.tsx` を消して、`pnpm routes` を流し、出た通し検証の `page.goto('/<複数形>')` も `'/'` に直します
- スマホ（`apps/mobile`）の画面は、出ません
- 出した画面は、見本のメモと同じ共通の部品（下の「画面の共通の部品」の `useDraft`・`DraftForm`・`DeleteConfirm`）を使うので、何度使っても、同じ形のコードはほとんど増えず、`pnpm score` の「コードの重複」の点は、ほぼ下がりません（表の定義で、同じ型の最後の項目が並ぶと、数行だけ重なることがあります）
- 自前のログインを持つアプリにだけ使えます（`--platform` で作ったアプリでは、`apps/api/src/auth.ts` が無いので、使えないと言って止まります）。DB の種類は、`apps/api/src/db/schema/columns.ts` から見分けます。アプリの一番上のフォルダで流します

**API を足す**

1. `apps/api/src/models/<name>.ts` に DB の読み書き（`<name>Model(db)` が関数の束を返す形）、`resources/<name>.ts` に API に出す形、`routes/<name>.ts` に Hono のルートを書く（見本はメモの `note.ts` / `notes.ts`。ログインが要るルートは `requireUser` を通し、model は `c.var.di.get('<name>')` で受け取る）
2. `apps/api/src/container.ts` に、その model を 1 行登録する（下の「依存を足す」）
3. `apps/api/src/index.ts` の `.route()` に 1 行足す
4. `packages/rpc/src/features/<name>/` に TanStack Query のフックを書き、`packages/rpc/src/index.ts` から export する
5. 画面は `@app/rpc` からそのフックを呼ぶ（レスポンスの型はサーバから推論されるので、手で型を書かない）
6. 動きを通す E2E を、`e2e/web/` に足す（見本は `notes.spec.ts`。ログインが要るルートは、`guard.spec.ts` に、ログインなしで 401 になることも足す）
7. スマホアプリ（Expo）も同じフックを呼べる（ログインの Cookie は、`apps/mobile/App.tsx` の `configureRpc` が付けます）

**依存を足す**（model・外の API を呼ぶ部品など。仕組みは [InferDI](https://inferdi.com) で、クラスもデコレータも使いません）

1. `apps/api/src/container.ts` に 1 行足す。例: `.registerFactory('mailer', (c) => mailer(c.get('env')), ['env'], 'scoped')`（`['env']` は、この部品が使うものの名前です。`env` は `Bindings`、`db` は `env.db`。書き間違えると、型で落ちます）
2. ルートで `c.var.di.get('mailer')` と書く（型は登録から付くので、手で書きません。ルートの型は、ログインが要るなら `UserEnv`〔`user.ts`〕、要らないなら `DiEnv`〔`container.ts`〕）

部品は、リクエストごとに作り直す（`'scoped'`）ので、DB や設定がリクエストごとに渡る公開先でも、同じ書き方で動きます。スコープを開いて閉じるつなぎは `apps/api/src/scope.ts` の短いミドルウェアで（InferDI の Hono 用の部品は、Hono の版に縛られないよう、使いません）、閉じるのに失敗しても、応答は壊さず、記録します。

**入力の間違いを返す**: サーバは、zod の message に `apps/api/src/limits.ts` のコード（`NOTE_ERRORS`）を入れ、`apps/api/src/routes/schemas.ts` の `badInput` が、欄ごとに全部まとめて `{ errors: [{ field: <欄の名前。欄に結び付かないものは null>, error: <コード> }] }` で返します（1 つのときも同じ形で、同じ欄の間違いは最初の 1 つだけ）。フックの `validationError` が、コードを文にできたものを `FieldErrors`（`@app/rpc`。`errors` に `{ field, message }` の並び）にして投げ、画面は `useFormError` で、全部の欄のそばに出して、最初の欄にフォーカスを移します。コードに無い 400 は、`rpcError` の汎用の文（HTTP の番号は出さない）になります。

**応答のヘッダーを、別のオリジンの画面から読む**: ファイル名の `Content-Disposition` などは、`apps/api/src/index.ts` の `cors` の `exposeHeaders` にその名前を足さないと、ブラウザが読めません。

**表を足す・変える**: `apps/api/src/db/schema/` を直して `pnpm db:generate` を流すと、`apps/api/migrations/` に migration ができます（作らずにコミットすると、コミットの前の確かめが止めます）。当て方は、下の「DB」の節から、たどれます。

**一覧に、並び順・絞り込みを足す**（`pnpm g crud` で出した一覧に。1 つの項目 `<項目>` で絞る形。出した並びは、作った新しい順です）

1. model（`apps/api/src/models/<name>.ts`）: `list` の `orderBy` に並べる項目を足します（`{ <項目>: 'desc', createdAt: 'desc', id: 'desc' }`。同じ値のあとの順も決めます）。絞り込みは、`list` に引数を足し、`where` に `{ createdBy: userId, <項目>: 値 ?? EmptyFilter }` と書きます（`undefined` を渡すと実行時に落ちるので、`drizzle-orm` の `EmptyFilter` で飛ばします）
2. route（`apps/api/src/routes/<plural>.ts`）: `.get('/', zValidator('query', z.object({ <項目>: z.coerce.number().int().optional() }), badInput), …)` にして、`c.req.valid('query').<項目>` を model に渡します（query の値は文字で届くので、数は `z.coerce.number()` で数にします）
3. フック（`packages/rpc/src/features/<plural>/` の `use<Plural>`）: `use<Plural>(値?)` にして、`queryKey` に値を入れます（`[...KEY, 値 ?? 'all']`）。`invalidate…` は `KEY` だけを渡す前方一致なので、そのままで、どの絞り込みの結果も更新されます
4. 呼ぶ側: `$get({ query: 値 === undefined ? {} : { <項目>: String(値) } })`（`query` の値は文字です。数のまま渡すと、型で落ちます）
5. 画面: 絞り込みの値を `useState` で持って、`use<Plural>(値)` に渡します。絞り込み中に 0 件のときの文は、何も無いときの文と分けます（`EmptyState` の `message`）

**文言を足す**: 画面の文字はコードに書かず、`packages/i18n/src/locales/ja/<section>.ts` にキーを足して `t('section.key')` で引きます。`en` にも同じ形で足します（`en/index.ts` の `satisfies Shape<typeof ja>` で、足りないと型チェックで落ちます）。節（`<section>.ts`）が 9 つ以上になると、`ja/index.ts` と `en/index.ts` の import の並びが、`pnpm score` の重複に数えられる（8 つまでは数えられない）ので、そのときは、いくつかの節を 1 つのファイルにまとめます。

**言語の決め方**: サーバは、リクエストの `Accept-Language` で言語を決め（`ja` と `en` だけ。合うものが無ければ `ja`。`packages/i18n/src/index.ts` の `i18nOfRequest`）、`<html lang>` と `<head>` の説明に出します（`Vary: Accept-Language` は `routes/__root.tsx` の `headers`）。ブラウザは、その `<html lang>` で始めます（`apps/web/src/lib/i18n.ts`。無いときだけ `navigator.languages`）。今のページは、どれも `ssr: false` なので、サーバが決めた言語で出るのは、この 2 つだけです。サーバで本文を描くページを足すときは、次の 2 つを守ります。

- サーバで描く所の文は、モジュールの `t`（`@app/i18n` の `t`）ではなく、`useTranslation()` か、`head` の `match.context.i18n` の `t` で引きます（モジュールの `t` は、サーバでは常に日本語になり、英語のブラウザで描き直したときに食い違うため）
- 共有の i18next（`@app/i18n` の `i18n`）の言語を、リクエストの途中で切り替えません（サーバは 1 つのプロセスで複数のリクエストを同時にさばくので、ほかのリクエストに別の言語が混ざるため）。リクエストごとの言語は、`apps/web/src/router.tsx` が `cloneInstance` で作り、`I18nextProvider` と router の context（`i18n`）で渡します

サーバで描くページの文言を直したら、`pnpm dev` を起こし直します（サーバ側が古い文言のままで、hydration の警告が一度出ることがあります）。確かめるには、`pnpm dev` を動かして、`curl -H 'Accept-Language: en'` と `ja` の要求を、交互に同時に 40 本ほど投げ、どの応答も自分の言語だけでできていることを見ます。

**ページを足す**: `apps/web/src/routes/` にファイルを足したら、`pnpm routes` を流し、作り直された `apps/web/src/routeTree.gen.ts`（生成物）の差分も、一緒にコミットします（しないと、push の前の確かめ〔`pnpm check:routes`〕が止めます）。題の付け方と、幅 320 の測り方は、下の「画面の共通の部品」にあります。

**部品を足す**: shadcn/ui の部品は `yes n | pnpm --filter @app/web exec shadcn add <name>` で `apps/web/src/components/ui/` に入ります（`yes n |` で、すでにある部品〔例: `dialog` が使う `button`〕を上書きするかの問いに「いいえ」と答えると、足したい部品だけが増えます）。新しい部品は、npm の `cn`（shadcn 製）を足して `import { cn } from "cn"` で読むので、`git diff apps/web/package.json` で `cn` が増えていたら、`pnpm --filter @app/web remove cn` で消し、足した部品の import を `@/lib/utils` の `cn` に直します（`cn` を 2 つにしない。`components/ui/` を手で直すのは、この import だけ）。

## 見本（メモ）を自分の機能に置き換えるとき、触る所

見本のメモは、次のファイルに散らばっています。ログインと `apps/api/src/scope.ts`・`apps/api/src/routes/health.ts`・`e2e/web/auth-surface.spec.ts`・`e2e/web/shared.ts` は、見本ではないので残します。足す・直す・消すの共通の部品（`apps/web/src/lib/draft.ts`・`apps/web/src/components/draft-form.tsx`・`apps/web/src/components/delete-confirm.tsx`）も、メモの画面が使っているだけで、見本ではないので残します。

- 表: `apps/api/src/db/schema/notes.ts`、`apps/api/src/db/relations.ts` の `notes`（直したら `pnpm db:generate`。まだ公開していなければ、`apps/api/migrations/` を消して `pnpm db:generate` で作り直してよい。手元の DB も、まっさらに戻す〔戻し方は、上の「手元で動かす」の、「DB の手元での動き方は」で始まる行が指す所。古い migration が当たったままだと、新しい migration が落ちる〕。公開したあとは、古い migration は消さず、新しく足す）。`pnpm g crud` と一緒に外すなら、`pnpm g crud` に `--no-migrate` を付け（先に作ると、外したあとの分と合わせて、migration が 2 つ増えます）、外したあとに `pnpm db:generate` を 1 回だけ流します
- サーバ: `apps/api/src/models/note.ts`・`apps/api/src/resources/note.ts`・`apps/api/src/routes/notes.ts`、`apps/api/src/container.ts` の `notes`、`apps/api/src/index.ts` の `.route('/api/notes', …)`、`apps/api/src/limits.ts` の `NOTE_BODY_MAX`・`NOTE_ERRORS`
- フック: `packages/rpc/src/features/notes/`、`packages/rpc/src/index.ts` の export
- 画面: `apps/web/src/components/notes.tsx`、`apps/web/src/routes/_app/index.tsx`（`<Notes />` を置く所と、`head` の題）、`e2e/web/notes.spec.ts`（アカウントを作る → ログアウト → ログインし直す、という、ログインの画面の確かめは、これだけが持っています。メモを足して消す所だけを自分の機能に置きかえ、ログインの流れは残します）、`e2e/web/guard.spec.ts`（中で `/api/notes` が 401 を返すことを見ていて、外したあとは落ちるので、自分の API の道に書きかえるか、消す。`pnpm g crud` で最初の API を足すなら、道具が、足した道の確かめを足すので、見本の確かめは、そのあとで消す）
- スマホ: `apps/mobile/components/notes.tsx`、`apps/mobile/App.tsx` の `<Notes />`、`apps/mobile/.maestro/notes.yaml`（スマホの画面も、見本のメモと同じ形なので、見本を外すと壊れます。自分の機能に置きかえます。`pnpm g crud` は、スマホの画面を出しません。スマホを使わないなら、作るときに `--no-expo` を付けます。作ったあとで外す手順は、用意していません。`apps/mobile/README.md` にも、メモの言及があります）
- 文言: `packages/i18n/src/locales/ja/notes.ts`・`packages/i18n/src/locales/en/notes.ts`（と、それぞれの `index.ts` の `notes`）、`packages/i18n/src/locales/ja/rpc.ts`・`packages/i18n/src/locales/en/rpc.ts` の `noteNotFound` と `actions` のメモの分、`packages/i18n/src/locales/ja/home.ts`・`packages/i18n/src/locales/en/home.ts` の `description`（検索や共有に出る、アプリの説明）
- 文書: この README の「入っているもの」「できること」「作り足すとき」、`docs/rules.md`・`docs/playbook.md`・`AGENTS.md` のメモの言及（`AGENTS.md` の、見本のメモを前提にした行は、見本を外したあと、書きかえます）。外したあとは、`メモ`・`note` を、この README・`docs/rules.md`・`docs/playbook.md`・`AGENTS.md` の全体で探して（`grep -n`）、直し残しを無くします。この節のはじめの段落と、「表」から「文書」までの箇条書き（AWS の段落も）は、見本が無くなると意味が変わるので消し、下の「`pnpm g crud` が頼りにしている形」は、`pnpm g crud` が使い続けるので残します

[aws] AWS のアプリは、見本の仕事（メモを作ると、S3 に控えが入る）も、見本です。この一覧には入っていません。外し方は、下の「AWS に公開する」の節の「見本を外すとき」にあります（置きかえるときは、同じ節の「仕事を足すとき」も、続けて読みます）。外したあとは、その節の一覧も、見本が無くなると意味が変わるので、消します。

**`pnpm g crud` が頼りにしている形**: 道具は、次の所を、形で探して足します（書く前に、足す場所を全部確かめ、見つからないと、何も書かずに止まります）。見本のメモを外すときも、この形は変えないでください。

- サーバ: `apps/api/src/db/relations.ts` の `import * as … from './schema/…'` の並びと、`defineRelations(` に渡す表の束（`authSchema`、または `{ ...authSchema, ...<表> }`。`defineRelations(authSchema, …)` は、道具が `{ ...authSchema, … }` に直して足します）と、その次の `(r) => ({`。`apps/api/src/index.ts` の `.route('/api/…', …)` の並び（最後の 1 つの次に足します）。`apps/api/src/container.ts` の `const root = new Container()` から最初の空行までの `.registerFactory(…)` の並び。`apps/api/src/limits.ts` の `export const WEB_PORT`（この手前に足します）
- 通し検証: `e2e/web/guard.spec.ts` の終わりの `})`（この前に、ログインなしで 401 になる確かめを 1 行足します。その行が使う `request` と、`./shared` の `API` は、残します）。`e2e/web/shared.ts` の `signUp(page)`（出した通し検証が、これでアカウントを作ります）
- 呼び出し側: `packages/rpc/src/index.ts` の `export { … } from './features/…'` の並びと、文言の `index.ts`・`rpc.ts` も、見本のメモと同じ形を頼りにします

## 動きの確かめ（E2E）

単体テストは、入れていません。動きは、アプリを実際に動かして（E2E で）確かめます。

**画面（Playwright）**: `pnpm e2e:web` を流すと、サーバ（`pnpm --filter @app/api dev`）と画面（`pnpm --filter @app/web dev`）を、もう起きていればそれを使い、無ければ起こして、Chromium で `e2e/web/` の流れを通します。見本は 3 つです。`notes.spec.ts` は、アカウントを作る → ログインし直す → メモを足す → 消す。`guard.spec.ts` は、ログインしていない人が、守られたページも API も開けないこと（ログインが要るルートを足したら、ここに、ログインなしで 401 になることを足します）。`auth-surface.spec.ts` は、上の「ログインの口」の確かめです。

- 確かめに使うアカウントは、でたらめなメールアドレスで作ります。アカウントを消す機能は無いので、手元の DB に残ります（メモは、確かめの中で消します）
- 番号は `apps/api/src/limits.ts` の `WEB_PORT` と `API_PORT` です。ほかのアプリが同じ番号で動いていると、そのアプリに繋がるので、番号を変えるか、そのアプリを止めてから流します
- ブラウザの本体（Chromium）が無いときは、`node_modules/.bin/playwright install chromium` で入れます（`e2e/web/package.json` の `@playwright/test` の版を上げたら、入れ直します）
- E2E は、時間がかかるので、push の前の確かめ（husky）と CI では流しません。動きを足したり変えたりしたときに、手元で流します

**スマホ（Expo）**: Maestro で通します（`pnpm e2e:mobile`）。用意するものと流し方は、`apps/mobile/README.md` の「動きの確かめ（Maestro）」にあります。

**部品の ID**: E2E は、文言ではなく、ID で部品を探します（言語や言い回しを変えても、壊れないため）。押す・入力する部品には、`data-testid` を付けます（`<画面>-<部品>`。ログインの画面なら `login-email`。欄の `id` は、`FormField` が、その欄の `data-testid` と同じ値にします）。付け忘れは、`pnpm lint`（ESLint の `local/test-ids`）が止めます。見る部品は、`eslint.config.mjs` の `TEST_ID_PARTS` で、`components/ui/`・`routeTree.gen.ts`・`{...props}` で属性を渡している要素・`asChild` の要素は、見ません。

スマホ（`apps/mobile`）の部品にも、画面と同じ部品には、同じ値の `testID` を付けます（`login-email` は、画面もスマホも同じです）。

## 画面の共通の部品

画面は、`apps/web/src` の共通の部品で、二度押し・待ち・エラー・知らせの作法をそろえています。画面を足すときは、次の部品を使い、画面ごとに書き直しません。見本は `components/notes.tsx` です。

ログインの画面の見本は `components/login-form.tsx` です。

- **`useOnce`**（`lib/once.ts`）: 書き込みの送信を `once((done) => mutate(入力, { onSettled: done }))` で包みます（TanStack Query の `isPending` は次の描画まで true にならず、素早い 2 回目の押下や Enter の連打を止められないため。`ConfirmBox` は中で使っています）
- **`SubmitButton`**（`components/submit-button.tsx`）: 送信中は輪と「…しています」（`pendingLabel`）になり、`disabled` でなく `aria-disabled` なので、フォーカスが外れません。サーバで描くページ（`ssr: false` にしないページ）では、ブラウザのふつうの送信にならないよう、画面が動き出すまで押せません（`lib/hydrated.ts` の `useHydrated`）
- **`FormField`・`useFormError`**（`components/form-field.tsx`・`lib/form-error.ts`）: 必須の欄が空でも送信は押せ、押すと、欄のそばに理由と `aria-invalid` が付いて、フォーカスが移ります（`errors.fail(欄, 文)`。空の欄が 2 つ以上なら `errors.failAll([{ field, message }, …])`。欄に付かないものは `errors.formError`。入力が変わったら `errors.clear()`）。長い文の欄は `components/ui/textarea.tsx` を `FormField` の中に置きます
- **`PasswordInput`**（`components/password-input.tsx`）: パスワード欄（見せる・隠す）。字数の決まりは、`FormField` の `hint` で、欄の下に先に書きます
- **`notify`**（`lib/notify.ts`）: 成功の知らせは `notify.success` で出し、`toast` を直に呼びません。`<AppToaster />` は `routes/__root.tsx` に 1 つで、幅 640px 未満は上、広い画面は右下に出ます。`components/ui/sonner.tsx` は `next-themes` の `useTheme` を使いますが、`ThemeProvider` は無いので、端末の明暗に従います
- **`INLINE_ERROR`**（`packages/rpc/src/query.tsx`）: 書き込みの失敗は、`MutationCache` が、`apps/web/src/router.tsx` の登録した知らせ（`notify.error`）で、必ず出します（登録が無いときは、コンソールに出し、黙って捨てません）。画面の中（欄のそば・`ErrorText`・`ConfirmBox`）に、すでに理由を出している書き込みのフックだけ、`meta: INLINE_ERROR` を付けて、二重に出さないようにします（見本の `useAddNote`・`useDeleteNote`）
- **`ConfirmBox`・`useDisclosure`**（`components/confirm-box.tsx`・`lib/disclosure.ts`）: 消す前の確かめ（開くと「やめる」にフォーカス、Escape で閉じ、閉じたら押したボタンに戻る）。ボタンの `ref` は、状態とは別の組で返ります（まとめると `react-hooks/refs` が止める）。消した行にはフォーカスが残らないので、見出し（`tabIndex={-1}`）に移します
- **`useDiscardGuard`・`DiscardConfirm`**（`lib/discard.ts`・`components/discard-confirm.tsx`）: 打った内容があるあいだ（`useMarkDirty`）、やめる・Escape・ほかのページへ・戻る・再読み込みで、捨てる前に確かめ、閉じたら直前の欄に戻ります（`useFieldFocus`）。テスト ID は `ConfirmBox` と同じ `<testId>-confirm`・`-yes`・`-no`
- **`useDraft`・`DraftForm`・`DeleteConfirm`**（`lib/draft.ts`・`components/draft-form.tsx`・`components/delete-confirm.tsx`）: 足す・直す・消すの画面の共通の部分です。`useDraft` が、欄の値・入力のまちがい・送信（`useOnce` を通ります）を持ち、`form.field('名前')`・`form.text('名前')`・`form.check('名前')` で欄につなぎます。`DraftForm` は、足す欄（打った内容があるあいだは、やめる・Escape・ほかのページへで、捨てる前に確かめます）と、直す欄（`onClose` を渡します。開くと最初の欄にフォーカス）の、枠・エラー・ボタン・Ctrl（Command）+ Enter です。`DeleteConfirm` は、`ConfirmBox` に、消すときの文を入れたものです。見本のメモと、`pnpm g crud` で出した画面は、同じ部品を使います（画面ごとに、枠を書き直しません）。テスト ID は、`DraftForm` に渡す `testId` から、`<testId>-form`・`-form-error`・`-add`（直す欄は `-save`）・`-cancel`・`-discard` になります
- **`EmptyState`**（`components/empty-state.tsx`）: 0 件のときの 1 行の説明だけで、枠・丸いアイコン・「…を書く」のようなボタンは付けません。次の操作が見えていないときだけ、ボタンを子に渡します
- **`RowsPlaceholder`**（`components/skeleton.tsx`）: 読み込み中の骨組み。本物の 1 行と同じ高さにして、行の作りを変えたら、骨組みも合わせます
- **`AppBrand`・`APP_MARK_HREF`**（`components/app-brand.tsx`・`lib/app-mark.ts`）: ヘッダーとタブの印（アプリ名の頭文字を `MARK_COLOR` の四角に乗せた SVG）。自分の印にするときは、`lib/app-mark.ts` だけを直します。`AppBrand` を flex の行に置くときは、`className="min-w-0"` を渡します（幅が足りないとき、アプリ名が折れずに「…」で切れます）
- **`ErrorText`・`LoadError`・`Loading`**（`components/error-text.tsx`・`load-error.tsx`・`center-screen.tsx`）: 失敗の表示（`role="alert"`）・取得の失敗（再試行つき）・待ち
- **`pressed`**（`lib/keys.ts`）: Enter・Escape は `pressed(event, 'Enter' | 'Escape')` で見て、`event.key` を直に比べません（日本語の変換を確定する Enter と、Safari の keyCode 229 では false）
- **`titleMeta`・`useDocumentTitle`**（`lib/app-title.ts`・`lib/document-title.ts`）: 画面ごとの題（「<画面の名前> | <アプリ名>」）。ルートの `head` に `titleMeta(match.context.i18n.t('…'))`、データが要る題と 404 は `useDocumentTitle`。画面を足したら、題も付けます
- **`PAGE_WIDTH`**（`lib/layout.ts`）: ヘッダーの中身（`components/app-header.tsx`）と本文（`routes/_app.tsx` の `<main>`）を、同じ幅（768px の中央寄せ）と余白（`px-4`）でそろえます。幅を変えるときは、ここだけを直します

サーバで描くページ（見本のログインとメモの画面は `ssr: false`）に欄を置くときは、動き出す前に入れた字が残るよう、React に値を持たせず、`name` を付けて、送るときに `FormData` から読みます（値を持たせると、動き出した最初の再描画で、入れた字が空に戻ります）。初めの値を入れた複数行の欄（`<textarea defaultValue="…">`）は、React 19 が動き出すときに、入れた字を初めの値で上書きするので、最初は空にして、動き出したあと空のままなら初めの値を入れます。

読み込みも書き込みも `networkMode: 'always'`（`packages/rpc/src/query.tsx`）なのは、TanStack Query の既定（`'online'`）だと、オフラインのあいだ理由を出さずに待ち、つながり直すと溜めた書き込みを黙って流すためです（`'always'` なら、すぐ失敗して理由が出ます）。確かめは、Playwright の `context.setOffline(true)`（`route.abort` ではなく）で、足す・消すがすぐ理由を出すことと、`setOffline(false)` に戻しても流れないことを見ます。

スマホアプリ（`apps/mobile`）は、`App.tsx` が、同じ失敗の知らせを `Alert` で出します。

`styles/globals.css` が、押す部品（`[data-slot='button']` と `[data-slot='input']`）を幅 640px 未満で高さ 40px 以上にし、押せる部品に指のカーソルを付け、リンクのフォーカスの輪をボタンと同じにし、小さいボタン（`size="sm"`）と知らせの字を 14px にします（`animate-enter`・`tap-target` も、ここ）。日本語を語の途中で折らないよう、`<body>`（`routes/__root.tsx`）に `[word-break:auto-phrase]` を付けています。文の中のリンクは `TEXT_LINK`（`lib/text-link.ts`）、出る動きは `animate-enter`（動きを減らす設定では動かさない）です。

**画面を足す・直すとき（幅 320）**: 幅 320 で、`document.documentElement.scrollWidth - window.innerWidth` が 0 以下であることと、右端が `clientWidth` を超える要素（読み上げ専用の `sr-only` と、固定の置き場所を除く）が 0 であることを、全部の画面（エラーや確かめの枠を出した形も）で測ります（横スクロールが 0 でも、画面の外へはみ出している要素があることがあります）。長い文を入れるボタンは、固定の高さにせず（`h-auto min-h-11`）、文を折り返せる形（`whitespace-normal`）にします。`grid` の列は、`grid-cols-1` で決めます（決めないと、列が中身の幅に合わせて広がり、カードが画面の外へ出ます）。ヘッダーに押す部品を足すときは、幅 640px 未満では絵だけにします（`max-sm:size-10 max-sm:px-0`。文字は `max-sm:sr-only`）。

## GitHub に上げる

`pnpm install` のあとで最初のコミットを作り、このフォルダを GitHub のリポジトリにします。`pnpm install` でできる `pnpm-lock.yaml` も一緒にコミットします。GitHub の CI も、公開先のビルドも、この lockfile を見て依存を入れます。`gh repo create` は、持ち主の GitHub のアカウントにリポジトリを足す操作なので、AI が流すときは、先に、リポジトリの名前と、非公開（`--private`）でよいかを、持ち主に確かめます。

```bash
git add -A && git commit -m "はじめのコミット"
gh repo create my-app --private --source . --push
```

`gh` は GitHub の CLI です。先に入れて、`gh auth login` でログインしてあるのが前提です。

GitHub で空のリポジトリを先に作って、`git clone` したフォルダ（`origin` が設定済み）にこのアプリを作ったときは、`gh repo create` の代わりに `git push -u origin main` で上げます（最初のブランチ名は `main` です）。

上げたあと、公開までに人がすること（公開先の秘密の登録など）は、`pnpm deploy:ready` で、済みとまだを見られます。`gh` で、登録してある名前だけを見ます（値は読みません）。まだのものには、何をどこでするかが出て、AI が代わりにできるものは、コマンドが 1 行で出ます（GitHub のリポジトリは、持ち主がよいと言ったら）。出力の終わりには、この一覧が、GitHub Actions で公開する道の分であることと、手元から公開する道の節の名前が出ます。
