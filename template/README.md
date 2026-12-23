# my-app

（このアプリが何をするものかを、ここに 1 行で書きます）

## 手元で動かす

[cloudflare] 用意するもの: Node.js 26.12 以上（`cf` コマンドが求めます）と、pnpm（`npm install -g pnpm`）。
[server] 用意するもの: Node.js 26 以上と、pnpm（`npm install -g pnpm`）。

```bash
pnpm install
pnpm dev
```

- 画面: http://localhost:3000 （ログインの画面が出ます。はじめてのときは、ボタンの下の「アカウントを作る」のリンクを押してから、メールアドレスとパスワードを入れて、「アカウントを作る」のボタンを押すと、入れます）
- 止めるときは、`pnpm dev` を動かしているターミナルで Ctrl+C を押します
- GitHub から取ってきたあとも、この 2 行で動きます。手元用の秘密の値を入れたファイルは git に入らず、取ってきた直後には無いので、無ければ `pnpm dev` が作ります（公開先の節の「手元で動かすとき」）
- 同じ PC の別のアプリと番号が重なるときは、`apps/api/src/limits.ts` の `WEB_PORT`（画面）と `API_PORT`（サーバ）を変えます。画面とサーバの番号と、サーバの URL の既定は、この 2 つから決まります。使われている番号のときは、黙ってずれずに、分かる文を出して止まります
- [server] 例外が 1 つあります。`.env` の `BETTER_AUTH_URL` に書いてある番号は、`limits.ts` を読まないので、`WEB_PORT` を変えても自動では変わりません。何がずれるかと、合わせ方は、下の「手元で動かすとき」にあります
- [db-postgres] DB の手元での動き方は、下の「DB」の節の「手元の DB」にあります。手元の PostgreSQL が使う 54320 番も、同じ PC の別のアプリと重なると、`pnpm dev` が `EADDRINUSE` で止まります。変え方も、そこにあります
- [cloudflare-sqlite] DB の手元での動き方は、下の「Cloudflare の DB（D1）」の節の「手元の DB」にあります
- [node-sqlite] DB の手元での動き方は、下の「Node.js のサーバで公開する」の節の「Node.js のサーバでの DB」にあります
- スマホアプリ（Expo）: 別のターミナルで `pnpm dev:mobile`。表示された QR を Expo Go で読みます。サーバの URL・scheme・Google と GitHub のログインの注意は `apps/mobile/README.md` にあります

## よく使うコマンド

| コマンド            | すること                                                             |
| ------------------- | -------------------------------------------------------------------- |
| `pnpm dev`          | サーバと画面（と手元の DB）を動かす                                  |
| `pnpm dev:api`      | サーバだけ動かす                                                     |
| `pnpm dev:web`      | 画面だけ動かす                                                       |
| `pnpm dev:mobile`   | スマホアプリを動かす（Expo）                                         |
| `pnpm check`        | 型・決まり（ESLint は警告でも落ちる）・書式をまとめて確かめる        |
| `pnpm check:routes` | 画面をビルドし、`routeTree.gen.ts` がずれていないか確かめる          |
| `pnpm score`        | コードの点数（目安）を測る（4 項目・合格点 80。`--json` で機械向け） |
| `pnpm e2e:web`      | 画面の E2E を流す（Playwright。動きを足した・変えたときに）          |
| `pnpm e2e:mobile`   | スマホの E2E を流す（Maestro などが要る）                            |
| `pnpm lint:fix`     | 直せる決まりの違反を直す                                             |
| `pnpm format`       | 書式を整える                                                         |
| `pnpm db:generate`  | 表の定義から migration を作る                                        |
| `pnpm db:studio`    | 手元の DB の中身を、ブラウザの Drizzle Studio で見る                 |

## AI に任せるとき

このフォルダを、AI の道具（Claude Code・Codex など）で開いて、作りたいものを、ふつうの言葉で伝えます。作りの決まりは `CLAUDE.md` にあり（`AGENTS.md` は、それを読むように言う 1 行です）、AI は、それを読んで進めます。

AI が変えたあとは、`pnpm check`・`pnpm score` で確かめられます。コミットと push の前の確かめ（husky）も、型・lint・書式の誤りを止めます。単体テストは、入れていません。動きは、アプリを実際に動かして（E2E で）確かめます（下の「動きの確かめ（E2E）」）。

## できること

- メールアドレスとパスワードで、アカウントを作ってログインできます（Google と GitHub は、設定を入れたときだけボタンが出ます。下の「ログインを設定する」）
- ログインした人が、自分のメモを足したり消したりできます（見本です。ここから作り足します。下の「作り足すとき」）
- ホームの上の「Hello World」は、API（`GET /api/hello`）から届いた値を、`@app/rpc` の `useHello` で取って出しています。型のついた呼び出しの見本です（自分の画面に置き換えるときは、消してかまいません）
- 画面は、二度押しで 2 回送らない・送信中の待ちの表示・欄のそばのエラー（全部の欄に、まとめて）・成功の知らせ・消す前の確かめ・書きかけを捨てる前の確かめ・読み込み中の骨組み・空の状態を、共通の部品でそろえてあります（下の「画面の共通の部品」）
- 画面の文言は日本語と英語で、ブラウザの言語に合わせます
- 失敗の文には、HTTP の番号やサーバのログのことを書きません（使う人むけの言葉にしてあります）。手がかりは、ブラウザの開発者ツールの「ネットワーク」と、`pnpm dev` の画面のサーバのログにあります
- スマホアプリ（Expo）からも、同じログインとメモが使えます

## テンプレートについて

ここから下は、このアプリのもとになったテンプレート（create-hono-tanstack-start）の説明です。構成・決まり・作り足し方・公開の手順が書いてあります。アプリに合わせて、書き換えてかまいません。

TanStack Start と Hono RPC で作るアプリの雛形です。ログイン（better-auth）と DB（Drizzle）が入っていて、ログインした人が自分のメモを足したり消したりできます。サーバの返す形を変えると、画面側の補完と型チェックもそのまま追いつきます。

## 入っているもの

| 場所                              | 中身                                                                                                                                                                                                          |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/api`                        | サーバ。Hono + Drizzle + better-auth。どの公開先でも同じコードで動く。部品の登録は `src/container.ts`（InferDI）。                                                                                            |
| `apps/web`                        | 画面。TanStack Start + Tailwind CSS v4 + shadcn/ui（白黒の既定色。端末のライト / ダークに合わせる）。ログインの画面と、メモの画面                                                                             |
| `apps/mobile`                     | スマホアプリ（Expo）。画面と同じ `@app/rpc` と `@app/i18n` を使い、同じログインとメモの読み書きができる。詳しくは `apps/mobile/README.md`                                                                     |
| `e2e/web`                         | 画面の E2E（Playwright）。`pnpm e2e:web` で流す。詳しくは下の「動きの確かめ（E2E）」                                                                                                                          |
| `packages/rpc`                    | サーバを呼ぶ共通の入口。Hono RPC のクライアントと TanStack Query のフック                                                                                                                                     |
| `packages/i18n`                   | 画面の文言（日本語と英語）。英語のキーが足りないと型チェックで落ちる                                                                                                                                          |
| `tools/ts-diagnostic-filter`      | Hono RPC の深い型で出る見かけのエラー（TS2589）を、エディタの表示からだけ外す                                                                                                                                 |
| `tools/ensure-env.mjs`            | 手元用の秘密を入れたファイルが無ければ、`pnpm dev` の前に作る（GitHub から取ってきた直後は、git に入らないので無い）                                                                                          |
| `.vscode/`                        | 保存したときの整形と ESLint、フォルダを開くと走る型チェックの watch                                                                                                                                           |
| `CLAUDE.md` / `AGENTS.md`         | AI が読む、このリポジトリの決まり                                                                                                                                                                             |
| `@hono/cli`                       | AI が、サーバを起こさずに、API の道の一覧を見たり、リクエストを送ったりする道具（`hono` コマンド。Cloudflare のアプリだけ。使い方は `CLAUDE.md` の「サーバを起こさずに確かめる」）                            |
| ESLint / Prettier / husky / turbo | コミットの前に型・書式・コメント・API と画面の境目・秘密の混入・migration の作り忘れを、push の前に CI と同じもの（画面のビルドは、画面か `packages` か `pnpm-lock.yaml` を触ったときだけ）を、手元で確かめる |
| `.github/workflows/ci.yml`        | `main` に入ったときだけ回る（GitHub Actions の無料の枠を、開発中の push や pull request で使わないため）                                                                                                      |

## ログインを設定する

ログインは [better-auth](https://www.better-auth.com/) です。設定なしで、メールアドレスとパスワードでアカウントを作って入れます。Google と GitHub は、サーバに設定を入れたものだけが、ログインの画面にボタンとして出ます。

**メールアドレスとパスワード**: ログインの画面で、ボタンの下の「アカウントを作る」のリンクを押すと、ボタンが「アカウントを作る」に替わります。メールアドレスとパスワードを入れて、そのボタンを押すと、アカウントができて入れます。次からは、メールアドレスとパスワードを入れて「ログイン」を押します。パスワードの長さは `apps/api/src/limits.ts` の `PASSWORD_MIN`（8 字）と `PASSWORD_MAX`（128 字）で、サーバと入力欄が同じ値を使います。

- メールアドレスの持ち主の確認（確認メール）と、パスワードの再設定は、入っていません。メールを送るサービスが要るためです。足すときは、better-auth の `emailVerification` と、`emailAndPassword` の `sendResetPassword` を使います
- メールアドレスを持っていれば、誰でも登録できます。同じメールアドレスでは、2 度アカウントを作れません
- 総当たりへの守りは、ログインの試行の回数の制限と、パスワードの計算の重さだけです。回数の制限は better-auth のもので、利用者の IP ごとに、ログインとアカウント作成は 10 秒に 3 回までです。数えは DB の `rate_limit` の表（better-auth が使う表で、`apps/api/src/db/schema/auth.ts` にあります）に持つので、公開先が要求を何台もの機械に振り分けても、同じ数を見ます。画面を開くたびに呼ばれるセッションの確認（`/get-session`）は、数えません。表には、利用者の IP アドレスが入ります。古い行は、better-auth があとの数えのついでに消すので、掃除は要りません
- 回数の制限がいつ効くかは、サーバが利用者の IP を見分けられるかで決まります。IP の入るヘッダーの名前（`CLIENT_IP_HEADER`）がサーバに渡っていれば、公開したサーバ（`BETTER_AUTH_URL` が `localhost` でないもの）では必ず効き、手元では効きません（`apps/api/src/auth.ts` の `rateLimit`）。渡っていなければ、better-auth の既定のとおり、`NODE_ENV` が `production` のときだけ効き、IP は `X-Forwarded-For` から読みます（値が 1 つのときだけ信頼するので、複数の中継を通ってきたときは、数えが利用者ごとにならず、全員で 1 つになります）。公開先ごとの今の姿は、公開先の節にあります
- スマホアプリ（Expo）も、同じログインです（`apps/mobile/README.md`）

**Google でログイン**:

1. Google Cloud の「API とサービス」→「認証情報」で、OAuth クライアント ID（ウェブアプリケーション）を作ります。承認済みのリダイレクト URI は `<サーバの URL>/api/auth/callback/google` です（手元の URL は、公開先の節の「手元で動かすとき」にあります）
2. 出たクライアント ID とクライアントシークレットを、`GOOGLE_CLIENT_ID` と `GOOGLE_CLIENT_SECRET` に入れます

**GitHub でログイン**:

1. GitHub の Settings → Developer settings → OAuth Apps で、OAuth App を作ります。Authorization callback URL は `<サーバの URL>/api/auth/callback/github` です（手元の URL は、公開先の節の「手元で動かすとき」にあります）
2. 出た Client ID と Client secret を、`GITHUB_CLIENT_ID` と `GITHUB_CLIENT_SECRET` に入れます

どちらも、値を入れてサーバを起こし直すと、ボタンが出ます。

**ログインの口**: better-auth が HTTP に出す入り口のうち、この見本の画面が使うのは、登録・ログイン・ログアウト・ログインの確認（と、Google・GitHub でのログインの行き帰り）だけです。使わない口は、`apps/api/src/auth.ts` の `CLOSED_PATHS` を better-auth の `disabledPaths` に渡して閉じてあり、404 を返します。使わない口を開けたままにすると、たとえば、ログインした人なら、だれでも別の Google・GitHub のアカウントを自分の利用者に足せる口（`/link-social`）があり、盗まれた 1 回のログインから居座る道になるためです。

- 残す口は、通し検証 `e2e/web/auth-surface.spec.ts` の `KEPT` に書いてあります。この通し検証は、どの口も、`KEPT` か `CLOSED_PATHS` のどちらか 1 つに入っていること、閉じた口は、ログインした状態でも 404 になることを確かめます
- パスワードを変える・名前を変える・アカウントを消す・ほかのサービスとつなぐ、といった機能を足すときは、その口を、`CLOSED_PATHS` から `KEPT` に移します。better-auth を上げて口が増えたときは、`pnpm e2e:web` が落ちるので、使う口は `KEPT`、使わない口は `CLOSED_PATHS` に入れます
- スマホアプリ（Expo）の Google・GitHub でのログインのために、`/expo-authorization-proxy` も残してあります
- `GET /reset-password/:token` だけは、閉じていません。`disabledPaths` は道の完全一致で、道に `:` が入るこの口は閉じられないためです。パスワードの再設定のメールを送る設定が入っていないので、トークンは作られず、どんなトークンを送っても、信頼する戻り先へ `?error=INVALID_TOKEN` を付けて返すだけです（信頼しない戻り先は 403 です）

**アカウントを消す機能を足すとき**: better-auth の既定のままだと、ログインして 1 日以内なら、パスワードなしの要求でもアカウントが消えます（画面でパスワードを聞いても、サーバは聞きません）。`user.deleteUser.enabled` を `true` にして `/delete-user` を開けるときは、あわせて、`hooks.before` で、パスワードの無い要求を断ります。例（`apps/api/src/auth.ts` に足す）:

```ts
import { APIError, createAuthMiddleware } from 'better-auth/api'

const requirePasswordToDelete = createAuthMiddleware(async (ctx) => {
  if (ctx.path === '/delete-user' && !ctx.body?.password)
    throw new APIError('BAD_REQUEST', { code: 'INVALID_PASSWORD', message: 'Invalid password' })
})
```

`betterAuth({ … })` の `hooks: { before: requirePasswordToDelete }` に渡します。

サーバが読む値:

| 名前                                        | 意味                                                                             |
| ------------------------------------------- | -------------------------------------------------------------------------------- |
| `BETTER_AUTH_SECRET`                        | ログインの情報を守る秘密の値。32 文字以上のでたらめな文字列。必須                |
| `BETTER_AUTH_URL`                           | サーバを公開した URL。入れないと、手元の `localhost`（`API_PORT`）として動く     |
| `WEB_ORIGIN`                                | 画面の URL。画面とサーバが別の場所にあるときに入れる                             |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google でログインするときの値                                                    |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | GitHub でログインするときの値                                                    |
| `CLIENT_IP_HEADER`                          | 利用者の IP が入るヘッダーの名前。入っていると、公開したサーバで回数の制限が効く |

秘密の値を作るコマンド: `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`

## 作り足すとき

見本のメモとあいさつを自分の機能に置き換えるときに触るファイルは、`CLAUDE.md` の「見本（メモ）を自分の機能に置き換えるとき、触る所」にあります。

**API を足す**

1. `apps/api/src/models/<name>.ts` に DB の読み書きを（`<name>Model(db)` が、関数の束を返す形）、`apps/api/src/resources/<name>.ts` に API に出す形を、`apps/api/src/routes/<name>.ts` に Hono のルートを書く（メモの `note.ts` / `notes.ts` が見本。ログインが要るルートは `requireUser` を通す。model は `c.var.di.get('<name>')` で受け取る）
2. `apps/api/src/container.ts` に、その model を 1 行登録する（下の「依存を足す」）
3. `apps/api/src/index.ts` の `.route()` に 1 行足す
4. `packages/rpc/src/features/<name>/` に TanStack Query のフックを書き、`packages/rpc/src/index.ts` から export する
5. 画面は `@app/rpc` からそのフックを呼ぶ。レスポンスの型はサーバから推論されるので、手で型を書かない（`@app/api` や `hono/client` を画面から直に import すると、ESLint が止める）
6. 動きを通す E2E を、`e2e/web/` に足す（見本は `notes.spec.ts`。ログインが要るルートは、`guard.spec.ts` に、ログインなしで 401 になることも足す。下の「動きの確かめ（E2E）」）
7. スマホアプリ（Expo）も同じフックを呼べる（ログインの Cookie は、`apps/mobile/App.tsx` の `configureRpc` が付けます）

**依存を足す**（model・外の API を呼ぶ部品など）

1. `apps/api/src/container.ts` に 1 行足す。例: `.registerFactory('mailer', (c) => mailer(c.get('env')), ['env'], 'scoped')`（`['env']` は、この部品が使うものの名前です。`env` は `Bindings`、`db` は `env.db`）
2. ルートで `c.var.di.get('mailer')` と書く（名前は補完に出て、型は登録から付きます。手で書きません）

なぜ、この形か: ① 部品が何を使うかが、`container.ts` の 1 か所で見えます。② リクエストごとに作り直す（`'scoped'`）ので、DB や設定がリクエストごとに渡る公開先でも、同じ書き方で動きます。仕組みは [InferDI](https://inferdi.com) です（クラスもデコレータも使いません）。リクエストごとにスコープを開いて閉じるつなぎは、`apps/api/src/scope.ts` の短いミドルウェアで、InferDI の Hono 用の部品は使いません（Hono の版に縛られないためです）。

**応答のヘッダーを、別のオリジンの画面から読む**: ファイル名の `Content-Disposition` などの応答のヘッダーは、`apps/api/src/index.ts` の `cors` の `exposeHeaders` にその名前を足さないと、ブラウザが読めません。

**表を足す・変える**: `apps/api/src/db/schema/` を直して `pnpm db:generate` を流すと、`apps/api/migrations/` に migration ができます。migration を作らずにコミットすると、コミットの前の確かめが止めます。当て方は、下の「DB」の節から、たどれます。見本の表を自分の表に置き換えるとき、まだ公開していなければ、`apps/api/migrations/` を消して、`pnpm db:generate` で最初の migration を作り直してかまいません。手元の DB も、まっさらに戻します（戻し方は、手元の DB の説明にあります。場所は、上の「手元で動かす」の、「DB の手元での動き方は」で始まる行が指しています。古い migration が当たったままだと、新しい migration が落ちます）。公開したあとは、古い migration は消さず、新しく足します。

**文言を足す**: 画面の文字はコードに書かず、`packages/i18n/src/locales/ja/<section>.ts` にキーを足して `t('section.key')` で引きます。`en` にも同じ形で足します（足りないと型チェックで落ちます）。節（`<section>.ts`）が 9 つ以上になると、`ja/index.ts` と `en/index.ts` の import の並びが、`pnpm score` の重複に数えられます（8 つまでは数えられません）。そのときは、いくつかの節を 1 つのファイルにまとめます。

**言語の決め方**: サーバは、リクエストの `Accept-Language` で言語を決め（`ja` と `en` だけ。合うものが無ければ `ja`。`packages/i18n/src/index.ts` の `i18nOfRequest`）、`<html lang>` と `<head>` の説明に出します。ブラウザは、その `<html lang>` で始めます（無いときだけ `navigator.languages`）。今のページは、どれも `ssr: false` なので、サーバが決めた言語で出るのは、この 2 つだけです。サーバで本文を描くページ（`ssr: false` にしないページ）を足すときは、次の 2 つを守ります。

- サーバで描く所の文は、モジュールの `t`（`@app/i18n` の `t`）ではなく、`useTranslation()` か、`head` の `match.context.i18n` の `t` で引きます。モジュールの `t` は、サーバでは常に日本語になり、英語のブラウザで描き直したときに食い違います
- 共有の i18next（`@app/i18n` の `i18n`）の言語を、リクエストの途中で切り替えません。サーバは 1 つのプロセスで複数のリクエストを同時にさばくので、ほかのリクエストに別の言語が混ざります。リクエストごとの言語は、`apps/web/src/router.tsx` が `cloneInstance` で作って渡します

サーバで描くページの文言（`packages/i18n`）を直したら、`pnpm dev` を起こし直します（サーバ側が古い文言のままで、hydration の警告が一度出ることがあります）。

確かめるには、`pnpm dev` を動かして、`curl -H 'Accept-Language: en'` と `ja` の要求を、交互に同時に 40 本ほど投げ、どの応答も自分の言語だけでできていることを見ます。

**ページを足す**: `apps/web/src/routes/` にファイルを足したら、`pnpm check:routes` を流します。画面をビルドして、ルートの一覧 `apps/web/src/routeTree.gen.ts`（生成物）を作り直すので、書き換わった差分も、一緒にコミットします（しないと、push の前の確かめが止めます）。ルートの `head` には、画面の題（`titleMeta`）も付けます（下の「画面の共通の部品」）。

**部品を足す**: shadcn/ui の部品は `pnpm --filter @app/web exec shadcn add <name>` で `apps/web/src/components/ui/` に入ります。見た目は Tailwind のユーティリティで書きます。AI が流すシェルでの足し方と、足したあとに直すこと（`cn`）は、`CLAUDE.md` にあります。

**画面を足す・直すとき（幅 320）**: 幅 320 で、`document.documentElement.scrollWidth - window.innerWidth` が 0 以下であることと、右端が `clientWidth` を超える要素（読み上げ専用の `sr-only` と、固定の置き場所を除く）が 0 であることを、全部の画面（エラーや確かめの枠を出した形も）で測ります（横スクロールが 0 でも、画面の外へはみ出している要素があることがあります）。長い文を入れるボタンは、固定の高さにせず（`h-auto min-h-11`）、文を折り返せる形（`whitespace-normal`）にします。`grid` の列は、`grid-cols-1` で決めます（決めないと、列が中身の幅に合わせて広がり、幅 320 で、カードが画面の外へ出ます）。ヘッダーに押す部品を足すときは、幅 640px 未満では絵だけにします（`max-sm:size-10 max-sm:px-0`。文字は `max-sm:sr-only`）。

## 動きの確かめ（E2E）

単体テストは、入れていません。動きは、アプリを実際に動かして（E2E で）確かめます。

**画面（Playwright）**: `pnpm e2e:web` を流すと、サーバ（`pnpm --filter @app/api dev`）と画面（`pnpm --filter @app/web dev`）を、もう起きていればそれを使い、無ければ起こして、Chromium で `e2e/web/` の流れを通します。見本は 3 つです。`notes.spec.ts` は、アカウントを作る → ログインし直す → メモを足す → 消す。`guard.spec.ts` は、ログインしていない人が、守られたページも API も開けないこと（ログインが要るルートを足したら、ここに、ログインなしで 401 になることを足します）。`auth-surface.spec.ts` は、ログインの口が、残す口か閉じた口のどちらかに入っていることと、閉じた口は、ログインした状態でも 404 になること（口が増えたら落ちます。詳しくは「ログインを設定する」にあります）。

- 確かめに使うアカウントは、でたらめなメールアドレスで作ります。アカウントを消す機能は無いので、手元の DB に残ります（メモは、確かめの中で消します）
- 番号は `apps/api/src/limits.ts` の `WEB_PORT` と `API_PORT` です。ほかのアプリが同じ番号で動いていると、そのアプリに繋がるので、番号を変えるか、そのアプリを止めてから流します
- ブラウザの本体（Chromium）が無いときは、`node_modules/.bin/playwright install chromium` で入れます。`e2e/web/package.json` の `@playwright/test` の版を上げたら、入れ直します
- E2E は、時間がかかるので、push の前の確かめ（husky）と CI では流しません。動きを足したり変えたりしたときに、手元で流します

**スマホ（Expo）**: Maestro で通します（`pnpm e2e:mobile`）。用意するものと流し方は、`apps/mobile/README.md` の「動きの確かめ（Maestro）」にあります。

**部品の ID**: E2E は、文言ではなく、ID で部品を探します（言語や言い回しを変えても、壊れないため）。押す・入力する部品には、`data-testid` を付けます（`<画面>-<部品>`。ログインの画面なら `login-email`）。付け忘れは、`pnpm lint`（ESLint の `local/test-ids`）が止めます。見る部品は、`eslint.config.mjs` の `TEST_ID_PARTS` です（shadcn などの部品を足したら、名前を足します）。`components/ui/`・`routeTree.gen.ts`・`{...props}` で属性を渡している要素・`asChild` の要素は、見ません。

スマホ（`apps/mobile`）の部品にも、画面と同じ部品には、同じ値の `testID` を付けます（`login-email` は、画面もスマホも同じです）。

## 画面の共通の部品

画面は、`apps/web/src` の共通の部品で、二度押し・待ち・エラー・知らせの作法をそろえています。画面を足すときも、この部品を使うと、同じ作法になります。AI 向けの決まりは、`CLAUDE.md` の同じ名前の節です。

| 部品                                | いつ使うか                                                                                                                       | 場所                                                               |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `useOnce`                           | 書き込みの送信を包む（素早く 2 回押しても、Enter を連打しても、1 回だけ送る）                                                    | `lib/once.ts`                                                      |
| `SubmitButton`                      | 送信ボタン（送信中は輪と「…しています」。フォーカスは外れない。サーバで描くページでは、画面が動き出すまで押せない）              | `components/submit-button.tsx`                                     |
| `FormField`・`useFormError`         | 欄のそばにエラーを出す（必須の欄が空のとき・サーバが返した入力エラー。全部の欄に、まとめて出して、最初の欄にフォーカスが移る）   | `components/form-field.tsx`・`lib/form-error.ts`                   |
| `PasswordInput`                     | パスワード欄（見せる・隠す）                                                                                                     | `components/password-input.tsx`                                    |
| `notify`                            | 足した・消したなど、成功の知らせ                                                                                                 | `lib/notify.ts`（`<AppToaster />` は `routes/__root.tsx`）         |
| `INLINE_ERROR`                      | 書き込みの失敗を、必ず画面に出す（画面の中に理由を出している書き込みのフックにだけ付ける。付けないフックの失敗は、知らせで出る） | `packages/rpc/src/query.tsx`・`apps/web/src/router.tsx`            |
| `ConfirmBox`・`useDisclosure`       | 消す前の確かめ（開くと「やめる」にフォーカス。Escape で閉じ、閉じたら押したボタンに戻る）                                        | `components/confirm-box.tsx`・`lib/disclosure.ts`                  |
| `useDiscardGuard`・`DiscardConfirm` | 書きかけを捨てる前の確かめ（やめる・Escape・ほかのページへ・戻る・再読み込み）                                                   | `lib/discard.ts`・`components/discard-confirm.tsx`                 |
| `RowsPlaceholder`                   | 読み込み中の骨組み（中身が出たときに動かないよう、本物の 1 行と同じ高さにする）                                                  | `components/skeleton.tsx`                                          |
| `AppBrand`                          | ヘッダーの、印とアプリ名（印は、アプリ名の頭文字。色と形は `lib/app-mark.ts` の 1 か所で、タブの印と同じ）                       | `lib/app-mark.ts`・`components/app-brand.tsx`                      |
| `EmptyState`                        | 0 件のとき（1 行の説明だけ。枠・アイコン・ボタンは付けない）                                                                     | `components/empty-state.tsx`                                       |
| `ErrorText`・`LoadError`・`Loading` | 失敗の表示・取得の失敗（再試行つき）・待ち                                                                                       | `components/error-text.tsx`・`load-error.tsx`・`center-screen.tsx` |
| `pressed`                           | Enter・Escape を見る（日本語の変換を確定する Enter では反応しない）                                                              | `lib/keys.ts`                                                      |
| `titleMeta`・`useDocumentTitle`     | 画面ごとの題（画面の名前とアプリ名）                                                                                             | `lib/app-title.ts`・`lib/document-title.ts`                        |
| `PAGE_WIDTH`                        | ヘッダーの中身と本文の幅をそろえる（768px の中央寄せ）                                                                           | `lib/layout.ts`                                                    |

サーバで描くページ（`ssr: false` にしないページ）に欄を置くときは、動き出す前に入れた字が残る形にします。React に値を持たせず（`value` を渡さず）、`name` を付けて、送るときに `FormData` から読みます。値を持たせると、動き出した最初の再描画で、入れた字が空に戻ります。見本のログインとメモの画面は `ssr: false` なので、送信ボタンは最初から押せます。

書き込みの失敗は、必ず画面に出ます。`packages/rpc/src/query.tsx` の `MutationCache` が、失敗を、`apps/web/src/router.tsx` が登録した知らせ（`notify.error`）に渡します（登録が無いときは、コンソールに出し、黙って捨てません）。画面の中（欄のそば・`ErrorText`・`ConfirmBox`）に、すでに理由を出している書き込みのフックだけ、`meta: INLINE_ERROR` を付けて、二重に出さないようにします（見本の `useAddNote`・`useDeleteNote`）。読み込みも書き込みも `networkMode: 'always'` にしているのは、TanStack Query の既定（`'online'`）だと、オフラインのあいだ、読み込みも書き込みも止めて待ち（理由が出ない）、つながり直したあとに、溜めた書き込みを黙って流してしまうためです。`'always'` なら、オフラインでは、すぐ失敗して、理由が出ます。

スマホアプリ（`apps/mobile`）は、`App.tsx` が、同じ失敗の知らせを `Alert` で出します。

`components/ui/sonner.tsx` と `components/ui/textarea.tsx` は shadcn の生成物です。幅の狭い画面（640px 未満）で押す部品を高さ 40px 以上にする規則、押せる部品の指のカーソル、リンクのフォーカスの輪、小さいボタンと知らせの字を 14px にする規則は、`styles/globals.css` にあります。日本語を語の途中で折らないよう、`<body>`（`routes/__root.tsx`）に `[word-break:auto-phrase]` を付けています。知らせの位置は、幅 640px 未満は上、広い画面は右下です（`components/app-toaster.tsx`）。

## GitHub に上げる

`pnpm install` のあとで最初のコミットを作り、このフォルダを GitHub のリポジトリにします。`pnpm install` でできる `pnpm-lock.yaml` も一緒にコミットします。GitHub の CI も、公開先のビルドも、この lockfile を見て依存を入れます。

```bash
git add -A && git commit -m "はじめのコミット"
gh repo create my-app --private --source . --push
```

`gh` は GitHub の CLI です。先に入れて、`gh auth login` でログインしてあるのが前提です。

GitHub で空のリポジトリを先に作って、`git clone` したフォルダ（`origin` が設定済み）にこのアプリを作ったときは、`gh repo create` の代わりに `git push -u origin main` で上げます（最初のブランチ名は `main` です）。
