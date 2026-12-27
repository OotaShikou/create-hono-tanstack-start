# create-hono-tanstack-start

[English](https://github.com/OotaShikou/create-hono-tanstack-start/blob/main/README.md) | 日本語

TanStack Start（画面）と Hono（API）を、Hono RPC の型でつないだアプリのテンプレートです。コマンド 1 つで、このテンプレートからアプリを作ります。ログイン（better-auth）と DB（Drizzle）つきで、公開先を Cloudflare・AWS・Node.js のサーバから 1 つ選べます。

**日本語か English。** 作るときに、言語を選べます。聞かれる質問も、作られるアプリの説明書き（`README.md`・`AGENTS.md`・`docs/rules.md`）も、コードの中の文（道具の出力・git の確かめの文・workflow の名前・エラーの文）も、選んだ言語になります（`--lang ja` か `--lang en`。対話では、いちばん最初に聞きます）。

```bash
npm create hono-tanstack-start@latest
```

要るものは、Node.js 26 以上と pnpm です。このコマンドは、使い方の記録を、どこにも送りません。

## 入るもの

- **画面と API が、型でつながる**: `apps/web`（TanStack Start + Tailwind CSS v4 + shadcn/ui + TanStack Query）と `apps/api`（Hono + Drizzle）を、`packages/rpc`（Hono RPC の型つきフック）でつなぎます
- **依存は、1 か所に登録する**: `apps/api/src/container.ts` に部品（メモの model・ログインなど）を登録し、ルートは `c.var.di.get('notes')` のように受け取ります（[InferDI](https://inferdi.com)。型は登録から付き、クラスもデコレータも使いません）
- **ログインと、動く見本**: better-auth（メールアドレスとパスワード。Google と GitHub は、設定を入れたときだけ）。ログインした人が、自分のメモを足したり消したりできる小さな形です。見本が使わないログインの口は、閉じてあります（404 を返します）
- **公開先は、1 つ選ぶ**: Cloudflare（Workers）・AWS（CloudFront + API Gateway + Lambda + RDS）・Node.js のサーバ（Docker）。選んだ公開先に要るファイル・依存・コマンドだけが入り、AWS と Node.js のサーバには、Cloudflare のものが 1 つも出ません。公開は、Cloudflare は `pnpm deploy:cf`、AWS は `pnpm deploy:aws` の 1 コマンドです（どちらも、GitHub の `main` に入ると、自動で流れます）
- **DB を選べる**: PostgreSQL か SQLite（Cloudflare では D1）。手元の PostgreSQL は、何も入れずに動きます（PGlite）。AWS だけは、手元でも、Docker の Floci の RDS（PostgreSQL）につなぎます
- **コマンドで、機能を足せる**: `pnpm g crud post title:string body:text done:boolean count:integer` の 1 回で、表（Drizzle）・migration・API・フック・画面・E2E まで、見本のメモと同じ形と共通の部品で出ます（型は `string`・`text`・`integer`・`boolean`。型の後ろに `?` を付けると、任意の項目になります）。道具は、このパッケージの中にあり、作ったアプリには、`package.json` の 2 行（`g` のスクリプト〔作ったときの言語が付きます〕と、このパッケージの版）だけが入ります。道具の文は、そのアプリの言語で出ます。`create-hono-tanstack-start g crud …` と呼んでも同じです（`--platform` のアプリでは、自前のログインが無いので、使えないと言って止まります）
- **AI に、そのまま任せられる**: AI が毎回読む短い決まり `AGENTS.md`（`CLAUDE.md` は、それを取り込む 1 行）と、触る所ごとのくわしい決まり `docs/rules.md`、コミットと push の前の確かめ（husky。型・ESLint・Prettier）、コードの点数（目安）を測る `pnpm score` が入ります。単体テストは入れていません。動きは、アプリを実際に動かして（E2E で）確かめます。画面は Playwright（`pnpm e2e:web`）、スマホのアプリは Maestro（`pnpm e2e:mobile`）です。押す・入力する部品に ID（`data-testid`・`testID`）が無いと ESLint が落とすので、E2E が部品を探せます
- **公開までに人がすることが、一覧で出る**: `pnpm deploy:ready` が、GitHub のリポジトリ・`gh`・公開先ごとの Secrets と Variables の登録を、上から順に、済み・まだで出します（`gh` に頼むのは名前の一覧だけで、値は読みません）。AI が代わりに入れてよいものには、コマンドが 1 行で出ます。全部済みなら、終了コードが 0 です
- **ほかに**: 日本語と英語の文言（`packages/i18n`）、スマホアプリ（Expo。要らなければ `--no-expo`）、GitHub Actions（CI と、Cloudflare と AWS への公開）

ログインを自分では持たず、共通のログインと課金を持つ「プラットフォーム」に聞くアプリも作れます（`--platform <名前>`。Cloudflare + SQLite のときだけ）。

## 使い方

```bash
npm create hono-tanstack-start@latest my-app
npm create hono-tanstack-start@latest .
npm create hono-tanstack-start@latest my-app -- --deploy node --docker-db --no-expo
npm create hono-tanstack-start@latest my-app -- --deploy node --db sqlite --no-expo
npm create hono-tanstack-start@latest my-app -- --lang en --platform acme
pnpm create hono-tanstack-start my-app --deploy aws
```

何も付けずに端末で流すと（`npm create hono-tanstack-start@latest` だけ）、フラグで決まっていないものを、この順に聞きます。

1. 言語: 日本語か English（いちばん最初に聞きます）
2. 作るフォルダの名前
3. どこにデプロイしますか？: Cloudflare（既定）・AWS・Node.js のサーバ。1 つ選びます
4. DB はどうしますか？: 公開先で選べるものが変わります。Cloudflare は PostgreSQL（既定。Hyperdrive を通して、Neon などにつなぎます）か SQLite（D1）、Node.js のサーバは PostgreSQL（既定）か SQLite（libSQL。ファイルか、Turso など）。AWS は RDS の PostgreSQL だけなので、聞かずに「DB は RDS の PostgreSQL です（手元では、Docker の Floci の RDS を使います）」と 1 行出します
5. 手元の PostgreSQL はどう動かしますか？（PostgreSQL のときだけ。AWS は、手元も Floci の RDS なので聞きません）: PGlite（既定。何も入れずに動く）か Docker
6. Expo（スマホアプリ）も入れますか？

選んだ結果は、作る前に 1 行にまとめて見せます（例: 「公開先: AWS ／ DB: PostgreSQL（手元は Floci RDS） ／ スマホアプリ: なし」）。選ぶ途中で Ctrl+C か Esc を押すと、何も作らずに「やめました」と言って、終了コード 1 で終わります。`--yes` のときと、端末につながっていないとき（CI や AI が流すとき）は、聞かずに既定（Cloudflare・PostgreSQL・PGlite・Expo あり）で作ります（フォルダを書かなければ、`my-app` に作ります。言語は、`--lang` を付ければその言語、付けなければパソコンの言語の設定で決まります）。`--platform` を付けたときは、公開先・DB・Expo は聞かず（Cloudflare・SQLite・スマホアプリなしに決まります）、フォルダの名前だけを聞きます（プラットフォームは、フラグだけで選びます）。選ぶ画面は [@clack/prompts](https://github.com/bombshell-dev/clack) です。

| オプション                       | 意味                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| フォルダ                         | 作る場所。`.` なら今のフォルダに作る                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `--lang ja\|en`                  | 質問・案内・作るアプリの説明書き・コードの中の文の言語。付けないと、対話では最初に聞き、`--yes` のときと端末につながっていないときは、パソコンの言語の設定（`LC_ALL`・`LC_MESSAGES`・`LANG`、無ければシステムの既定。`ja` で始まれば `ja`、それ以外は `en`）で決める。知らない値は、選べる値を言って止まる                                                                                                                                                      |
| `--deploy cloudflare\|aws\|node` | どこにデプロイするか。`cloudflare`（既定）・`aws`（CloudFront + API Gateway + Lambda + RDS。Terraform。手元の開発は、Docker の Floci の RDS）・`node`（Node.js のサーバ。Dockerfile つき）。1 つだけ選べる。知らない値は、選べる値を言って止まる                                                                                                                                                                                                                |
| `--db postgres`                  | DB を PostgreSQL にする（既定）。手元は PGlite（何も入れずに動く PostgreSQL）か Docker（AWS は、Docker の Floci の RDS）、Cloudflare では Hyperdrive を通す。つなぎ先は接続文字列で決まるので、Neon・Supabase・RDS・自分で立てた PostgreSQL のどれでも使える                                                                                                                                                                                                    |
| `--db sqlite`                    | DB を SQLite にする。Cloudflare では D1、Node.js のサーバでは libSQL（ファイルか、Turso などの遠くの libSQL）。`--deploy aws` とは一緒に使えない（AWS は PostgreSQL だけ）                                                                                                                                                                                                                                                                                      |
| `--docker-db`                    | 手元の PostgreSQL を Docker で動かす（既定は PGlite）。`compose.dev.yaml` の `postgres:19` が `pnpm dev` と一緒に起きる。`--db postgres` のときだけ（`--deploy aws` とは一緒に使えない。AWS の手元の DB は、Floci の RDS）                                                                                                                                                                                                                                      |
| `--no-expo`                      | スマホアプリ（Expo）を入れない                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `--expo`                         | スマホアプリ（Expo）を入れる（既定）                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `--platform <名前>`              | ログインを自分では持たず、プラットフォームに聞くアプリを作る。`<名前>` は、プラットフォームの Worker の名前の頭（`<名前>-api`・`<名前>-web`。英小文字で始まる、小文字の英数字とハイフン。ハイフンは、続けて書けず、最後にも置けません。40 字まで）。`--deploy cloudflare`・`--db sqlite`・スマホなしでだけ使える（`--deploy aws`・`--db postgres`・`--docker-db`・`--expo` と一緒に付けると、何が使えないかを言って止まる）。付けるだけで、その組み合わせになる |
| `--no-install`                   | 作ったあとに `pnpm install` をしない（既定は、入れる）                                                                                                                                                                                                                                                                                                                                                                                                          |
| `--yes`, `-y`                    | 何も聞かずに既定で作る（作ったあとの起動もしない）                                                                                                                                                                                                                                                                                                                                                                                                              |
| `--help`, `-h`                   | 使い方を出す                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

作り先のフォルダは、まだ無いか、空であること（`.git` と `.DS_Store` だけなら空とみなします。それ以外があると、何も書かずに止まります）。ホーム・デスクトップ・書類・ダウンロード（`~`・`~/Desktop`・`~/Documents`・`~/Downloads`）とディスクの一番上には、空に見えても作りません（「.」をうっかり打って、デスクトップが git の管理に入るのを防ぐためです）。フォルダは 1 つだけ指定します。知らないオプションは、使い方つきのエラーで止まります（以前の `--aws` と `--node` は、`--deploy aws` と `--deploy node` になりました）。作ったあと、まだ git の管理の中でなければ `git init` もします（ほかのリポジトリの中の下のフォルダに作ったときは、`git init` をせず、案内に出します）。数字で始まる名前には、先頭に `app-` を付けます（AWS のスタックの名前が英字で始まる必要があるため）。

作ったあとは、作ったフォルダで `pnpm install` まで流します（出力はそのまま出ます。コミット前の確認の husky は `pnpm install` で入るので、`git init` を先にします）。対話で作ったときは、最後に「このまま手元で起動しますか？」と聞き、「はい」なら `pnpm dev` を流します（止めるのは Ctrl+C）。`--yes` のときと、端末につながっていないとき（CI や AI が流すとき）は、聞かず、起動もしません。`--no-install` を付けると依存を入れずに終わり、案内に `pnpm install` が出ます。`pnpm` が見つからないときは、止まらずに、`npm install -g pnpm` で入れる案内を出します。`pnpm install` が失敗したときは、作ったファイルを残したまま、やり直し方を出して、終了コード 1 で終わります。

作ったあと、何を作るかを AI に渡して、公開まで任せられます。作ったフォルダで `pnpm g plan "<何を作るか>" [--figma <URL>]` を流すと、一番上に `docs/plan.md` ができます（作るもの・デザインの URL・このアプリの土台〔公開先・DB・スマホのアプリの有無・ログインの形。アプリのファイルから見分けて書きます〕・AI が埋める空の節）。AI に、`docs/plan.md` と `docs/playbook.md`（作られるアプリに入る、AI が進める手順の紙）を読んで進めるよう頼むと、AI は、計画を書き、公開までに人がすること（`pnpm deploy:ready`）を出し、作って、確かめ、公開して、報告します。

終わりの案内と、手元で開く場所、秘密のファイル、公開のコマンドは、公開先で変わります。

| 公開先       | 手元（`pnpm dev`）                                                                                             | 秘密のファイル（どれも git に入らず、権限は 600）                                                                                                                      | 公開                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------ | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `cloudflare` | 画面は http://localhost:3000、サーバは http://localhost:8787/api/health                                        | `apps/api/.dev.vars`（手元用）と `apps/api/.env.deploy`（公開用。PostgreSQL のときは `DATABASE_URL=` の空の行も入る）                                                  | `pnpm deploy:cf` の 1 コマンド（PostgreSQL のときは、先に `apps/api/.env.deploy` の `DATABASE_URL` に、公開先の PostgreSQL の接続文字列を書く）                                                                                                                                                                                                                                                                                                        |
| `aws`        | 画面も API も http://localhost:3000（API は同じ場所の `/api`）。DB は Docker の Floci の RDS（初回は 2〜3 分） | 一番上の `.env`（手元の `pnpm dev` が読む）・`.env.aws`（公開用。秘密と、空の `TF_STATE_BUCKET=`・`AWS_REGION=` の行）・`.env.aws.local`（手元の Floci 用）            | Lambda に載せた形を、手元（Floci。Docker だけで足りる）で試すのが `pnpm deploy:aws:local`（インフラを作って確かめるのは `pnpm tf:local`・`pnpm aws:local`・`pnpm e2e:aws`）、本番は、`main` に入れると GitHub から公開されます（先に `infra/bootstrap.yaml` で、はじめの 1 回の用意をします）。PC から手で流すなら `pnpm deploy:aws`（先に `.env.aws` に `TF_STATE_BUCKET` と `AWS_REGION` を書く）。DB（RDS の PostgreSQL）も公開のときに一緒にできる |
| `node`       | 画面も API も http://localhost:3000（API は同じ場所の `/api`）                                                 | 一番上の `.env`（手元の `pnpm dev` も、手元で本番の形を起こす `pnpm start` も、これ 1 つを読む。PostgreSQL のときは `compose.yaml` が読む `POSTGRES_PASSWORD` も入る） | `pnpm build:node` のあと `pnpm start`（Docker のイメージにして持っていける）。手順は、作られたフォルダの `README.md` の「Node.js のサーバで公開する」                                                                                                                                                                                                                                                                                                  |

DB の中身を見るのは、どの公開先でも `pnpm db:studio`（Drizzle Studio）です。

`--platform` で作ったアプリは、秘密のファイルが `apps/api/.dev.vars`（手元用）と `apps/api/.env.deploy`（公開用）の 2 つで、どちらも `PLATFORM_SECRET=` の 1 行（空。プラットフォームの側と同じ値を書きます）です。画面・ログインの部品・ログインの表は、プラットフォームに聞く形になり、手元でプラットフォームも起こす手順と、プラットフォームの側が守る約束は、作られたフォルダの `README.md` の「ログインを設定する」にあります。

手元の番号（画面 3000・サーバ 8787）は、作ったアプリの `apps/api/src/limits.ts` の `WEB_PORT` と `API_PORT` の 1 か所で決まります。同じ PC の別のアプリと重なるときは、ここだけを変えます（`--platform` で作ったアプリは、手元のプラットフォームの番号も、同じファイルの `PLATFORM_WEB_PORT`（画面。3200）と `PLATFORM_API_PORT`（サーバ。8987）にあります）。手元の秘密のファイル（`apps/api/.dev.vars` か `.env`）は git に入らないので、GitHub から取ってきた直後には無いのですが、無ければ `pnpm dev` が作ります。

入るものの一覧: pnpm + turbo のモノレポ、`apps/api`（Hono + Drizzle + better-auth）、`apps/web`（TanStack Start + Tailwind CSS v4 + shadcn/ui + TanStack Query）、`apps/mobile`（Expo。画面と同じログインとメモ）、`packages/rpc`（Hono RPC の型つきフック）、`packages/i18n`（日本語と英語の文言）、ESLint / Prettier / husky（コミットと push の前の確かめ）、`e2e/web`（画面の確かめ。Playwright。`pnpm e2e:web` で手で流す）、AWS では `e2e/aws`（手元の Floci に載せたものの確かめ。`pnpm e2e:aws`）と、Expo があるときは `apps/mobile/.maestro`（スマホのアプリの確かめ。Maestro。`pnpm e2e:mobile`）、VS Code の設定、GitHub Actions（開発中の push と pull request では回らず、`main` に入ったときに回る。CI と、Cloudflare では、CI が通ったときだけ `pnpm deploy:cf` まで流す `deploy.yml`）、`pnpm score`（コードの点数（目安）。簡潔さ・重複・要所の決まり・型と lint の 4 項目を、道具と数字で測る。`tools/score.mjs`）、`AGENTS.md` / `CLAUDE.md` / `docs/rules.md`。AWS と Node.js のサーバでは、画面と API を 1 つにまとめた Node.js のサーバ（`apps/server`）も入ります。AWS では、さらに `infra/`（Terraform）・`compose.aws.yaml`（手元の Floci）・`tools/aws-local.mjs` と `tools/aws-deploy.mjs` も入ります。手元用の秘密の値と、公開用の秘密の値は、作るときに別々の乱数で入れます。使い方は、作られたフォルダの `README.md` にあります。

## 0.9.0 で変わったこと

- AWS で作られるアプリ（`--deploy aws`）も、Cloudflare のアプリと同じに、`main` にマージすると公開されるようになりました。`.github/workflows/deploy.yml` が、CI を流し、通ったときだけ `pnpm deploy:aws` を流します。AWS には、鍵を GitHub に置かず、OIDC で入り、公開に使う値が登録されていないあいだは、公開を飛ばします（CI は流れます）。持ち主が自分の AWS で 1 回だけする用意（Terraform の状態を置く S3 のバケット・GitHub の OIDC の入口・このリポジトリの `main` の GitHub Actions だけが引き受けられる役割）は、CloudFormation のテンプレート 1 ファイル `infra/bootstrap.yaml` にまとめ、手順を、作ったフォルダの README に書きました
- `pnpm deploy:aws` を、人がいなくても流せる形にしました。`.env.aws` が無くても、3 つの値が環境変数にあれば進み、`terraform plan` で差分を出し、その計画を当て（聞くのは端末のときだけ。GitHub と `--yes` は、聞かずに当てます）、そのあと `/api/health` が返るかを見て、返らなければ終了コード 1 で終わります
- 本物の DB を、まちがって消せなくしました（RDS の `deletion_protection = true`）。消す・作り直すときの順は、README に書きました
- どの公開先でも使える `pnpm deploy:ready` を足しました。公開までに人がすること（GitHub のリポジトリ・`gh`・秘密と Variables の登録）を、上から順に、済み・まだで出し、全部済みのときだけ終了コード 0 で終わります。`gh` が出す名前だけを読み（値は読みません）、AI が代わりにしてよいものには、コマンドを 1 行で出します
- 作ったあとに「何を作るか」を AI に渡す入口を足しました。作ったフォルダで `pnpm g plan "<何を作るか>" [--figma <URL>]` を流すと、一番上に `docs/plan.md`（作るもの・デザインの URL・このアプリの土台・AI が埋める空の節）ができます。土台（公開先・DB・スマホのアプリの有無・ログインの形）は、アプリのファイルから見分けて書き、見分けられないものは「分からない」と書きます。あわせて、作られるアプリに、AI が進める手順の紙 `docs/playbook.md`（読む → 計画を書く → 人がすることを出す → 作る → 公開する → 報告する）が入ります。公開先ごとの違いは、1 つの紙から出し分けます
- `pnpm g crud` で、項目の名前を `author` にしても、サーバが起きるようになりました。これまでは、足される「作った人への関係」の名前が `author` で、項目の名前とぶつかり、`pnpm check` は通るのに、サーバが起きませんでした。関係の名前を `createdByUser` に変え、`createdByUser` は、項目の名前に使えない名前に足しました
- 「紙だけで通す」2 回目で出た迷い所を直しました。(1) `pnpm g crud` に、日付の型 `date` を足しました（`pnpm g crud book title:string readOn:date`。値は `2026-01-31` の形の文字で、入力欄は日付の欄です。`?` で任意にもできます）。作ったあとの出力は、画面のビルドの出力を、うまくいったときは出さず、「作りました」の一覧と「次にすること」が、最後に読めます。(2) `AGENTS.md` の最初に、「作るものを頼まれたら、まず `pnpm g plan "<何を作るか>"`、次に `docs/playbook.md` の順に進む」を足し、`docs/playbook.md` に、人がすることの伝え方・作る段の終わりの確かめ・報告の置き場を足しました。(3) README に、一覧に並び順・絞り込みを足す手順を書きました（実際のアプリに足して、通ることを確かめてから書きました）。(4) `pnpm deploy:ready` は、GitHub のリポジトリを「AI でもできる（持ち主がよいと言ったら）」と出し、出力の終わりに、この一覧が、GitHub Actions で公開する道の分であることを出します。(5) DB の番号（PGlite の 54320）は、`limits.ts` に置けなかったので、番号がある所の一覧を、README に書きました
- Cloudflare で作られるアプリの公開のワークフロー（`deploy.yml`）を、本物の GitHub で、はじめて流して（非公開のリポジトリに入れた、Cloudflare + D1 のアプリ）、分かったことを直しました。確かめ（CI）と、値が登録されていないあいだ公開を飛ばす所（`ready`・`needs`）は、動きました。(1) `BETTER_AUTH_SECRET` を登録しないまま、Cloudflare の 2 つの値だけを登録して流すと、公開のジョブは、何も公開せずに止まります。そのときの文は、手元の `apps/api/.env.deploy` を直す案内で、GitHub の上では役に立たなかったので、GitHub の上では、Secrets に登録する案内になりました（`--platform` は `PLATFORM_SECRET`）。(2) `DATABASE_URL` は、PostgreSQL のアプリの `deploy.yml` にだけ出ます（これまでは、Cloudflare のどのアプリにも出ていました）。(3) 秘密の値と Variables は、ジョブ全体でなく、`apps/api/.env.deploy` に書く段と、公開する段にだけ渡すので、`pnpm install` の段からは見えません（AWS の `deploy.yml` も同じです。`pnpm deploy:aws` に渡る値は、前と同じです）。まだ流していないのは、値を渡しての公開と、本物の Cloudflare への公開です
- Node.js のサーバで作られるアプリは、前の版と、`pnpm deploy:ready`・`docs/playbook.md` と文書の分だけが違います。Cloudflare・`--platform` で作られるアプリは、それに加えて、`deploy.cf.mjs` と `.github/workflows/deploy.yml` が違います（どちらも `diff -r` で確かめました）。本物の AWS では流していません。GitHub の上で流したのは、上の Cloudflare + D1 のアプリだけです。手元の Floci で確かめたことと、本物の AWS や GitHub でしか確かめられないことは、`CHANGELOG.md` にあります

## 0.8.0 で変わったこと

- AWS で作られるアプリ（`--deploy aws`）の `pnpm dev` が、PGlite でなく、手元の Floci（Docker）の中の RDS（PostgreSQL）につながるようになりました。`pnpm dev` が Floci を起こし、手元の AWS に何も載っていなければ、`pnpm deploy:aws:local` と同じこと（ビルド → Terraform で公開）を先にして（初回は 2 分ほど。載っているあとは、何も載せ直さず、数秒で起きます）、DB の接続の情報を、Lambda と同じサーバの秘密（Secrets Manager）から読んで、API に渡します。`pnpm db:migrate`・`pnpm db:studio`・`pnpm e2e:web` も、同じ RDS が相手です。Docker が要ります。AWS のアプリには、PGlite の依存・スクリプト・`.data/` の無視・手元の DB の説明は、もうありません
- `--deploy aws` と `--docker-db` は、一緒に使えなくなりました（わけを言って断ります）。AWS を選ぶと、手元の PostgreSQL（PGlite か Docker）を、聞かなくなりました
- AWS で作られるアプリの入口を、「動かす場所」で分けました。「何をするか」は `apps/api`、「どこで動かすか」は `apps/server/src/lambda/`（サーバの入口 `server.ts` と、仕事の入口 `jobs.ts`）、「どうつなぐか」は `infra/` に書きます。裏で動かす処理（SNS → SQS → Lambda）は、`apps/api/src/jobs/` に Hono のルートとして書き、頼む側は `jobs.notes.archive.$post({ json: note })` のように、Hono RPC のクライアントで呼びます（型が合わないと `pnpm typecheck` で落ちます。これまで、SQS で渡すメッセージには型がありませんでした）。仕事を足すのは、ルートを 1 つ足すだけです。`pnpm dev` の API も、手元の SNS に仕事を頼み、Floci の Lambda が動かします。作るものは 37 個から 38 個になり、見本を外す一覧は、「見本の仕事だけ」「仕事の通り道ごと」「EC2 の見本」の 3 つになりました
- ほかの公開先（Cloudflare・Node.js のサーバ）で作られるアプリは、前の版と、中身が 1 字も変わりません（`diff -r` で確かめました）。確かめたことと、確かめていないことは、`CHANGELOG.md` にあります

## 0.7.0 で変わったこと

- AWS で作られるアプリ（`--deploy aws`）が、AWS CDK でなく Terraform（`infra/`）で作る形になり、自分の PC の Docker だけで、インフラを作って・直して・確かめられるようになりました。`pnpm deploy:aws:local` が、手元の Floci（AWS の代わり）に、2 分ほどで載せます。`pnpm tf:local` が `terraform`、`pnpm aws:local` が `aws` を、手元の Floci に向けて流し、`pnpm e2e:aws` が通し検証、`pnpm destroy:aws:local` が全部を消します（`terraform` も `aws` も PC には入れません。手元のコマンドは、にせの認証情報しか持たないので、本物の AWS には届きません）。サーバの入口は、Lambda の関数 URL から、API Gateway の HTTP API に変えました（CloudFront の後ろに関数 URL を置くと、手元でだけ要る設定が出て、同じ定義を本物に出せないため）。見本として、知らせの流れ（メモを作ると、SNS → SQS → Lambda を通って、S3 に控えが入る）と、EC2 の見本（手元でだけ作る）を足し、権限（IAM）も手元で確かめます
- AWS の秘密のファイルが変わりました。`.env.aws`（公開用）は `TF_VAR_better_auth_secret=`・`TF_STATE_BUCKET=`・`AWS_REGION=` を持ち（あとの 2 つは、`pnpm deploy:aws` の前に書きます）、`.env.aws.local` は手元の Floci 用です。`pnpm deploy:aws` には、PC の `terraform` と、状態を置く S3 のバケットが要ります
- この定義は、手元の Floci でだけ確かめていて、本物の AWS には出していません。前に作ったアプリは、自動では変わりません（CDK で公開したものを Terraform に移す手順は、用意していません）。確かめたことと、確かめていないことは、`CHANGELOG.md` にあります
- 作られるアプリの、使われていない小物・見本の名残・説明と実物の食い違いを直しました。ホームの上の「Hello World」の見本（`GET /api/hello`・`useHello`・`Greeting`）を外し、サーバが起きたかを見る道 `GET /api/health`（ログインなしで開け、`{ "status": "ok" }` を返す）に替えました（通し検証が、これでサーバが起きるのを待ちます。見本のメモではないので、残します）。使われていなかったもの（`notify.warning`・PostgreSQL のアプリの `relations` の export・`Scope` 型の export・等幅のフォント Geist Mono・画面とスマホの `hono` の依存）を消しました。スマホだけが使っていたフックと文言（`useNoteList`・`useSignInForm` の一部・`notes.placeholder`）は、スマホの側へ移したので、スマホなしで作ったアプリに、使われない export と文言が残りません。失敗の記録は、原因（`cause`）を持たないエラーの文も出します（たとえば「`BETTER_AUTH_SECRET` が要ります」）。原因を持つエラーは、これまでどおり原因の文だけで、DB に渡した値は記録に出ません。`docs/rules.md` の `--docker-db` と Node.js のサーバの `pnpm start` の話は、そのアプリにだけ出ます。Cloudflare に公開するアプリの Node.js の版は、ほかの公開先と同じ 26 以上になりました（`cf` 1.2.0 以降は 22.19 以上で動くため）
- 作られるアプリの説明書きを短くしました。AI が作業のたびに読むのは `AGENTS.md`（既定の日本語で 766 字）だけになり、`CLAUDE.md` は、それを取り込む `@AGENTS.md` の 1 行です。これまで `CLAUDE.md`（既定の日本語で 29,755 字）にあった決まりは、触る所ごとの節に分けた `docs/rules.md`（同じく 14,337 字）へ移し、AI は、触る所の節だけを読みます。コードや型検査で分かること・確かめた記録・もう無いフックの話は消し、くわしい説明・手順は `README.md` へ移しました。`README.md` からは、入っていない機能の手順（定期実行・回数の制限の束縛の足し方）と、確かめていない公開の道（Workers Builds）を消しました。何をどこへ移したかは、`CHANGELOG.md` にあります

## 0.6.3 で変わったこと

- 作られるアプリは、使わないログインの口を、はじめから閉じるようになりました。better-auth は HTTP に 31 本の口（Expo なしでは 30 本）を出しますが、見本の画面が使うのは、登録・ログイン・ログアウト・ログインの確認と、Google・GitHub でのログインの行き帰り（Expo ありでは `/expo-authorization-proxy` も）だけです。残りは、開いたまま作られていました。たとえば、ログインした人なら、だれでも、別の Google・GitHub のアカウントを自分の利用者に足せる口（`/link-social`）があり、盗まれた 1 回のログインから居座る道になります。使っていない 22 本（`apps/api/src/auth.ts` の `CLOSED_PATHS`。better-auth の `disabledPaths` に渡します）は、404 を返します。`GET /reset-password/:token` だけは、`disabledPaths` が道の完全一致で、道に `:` が入るため閉じられず残りますが、再設定のメールを送る設定が無いので、`?error=INVALID_TOKEN` を付けて信頼する戻り先へ返すだけです
- 通し検証 `e2e/web/auth-surface.spec.ts` を足しました。確かめは 2 つで、better-auth が出す口が、どれも、残す口（`KEPT`）か閉じた口（`CLOSED_PATHS`）のどちらかに入っていること（better-auth を上げて口が増えると、`pnpm e2e:web` が落ちます）と、閉じた口が、ログインした状態でも 404 になることです。作られるアプリの `README.md` と `CLAUDE.md` に、口が要る機能（パスワードを変える・名前を変える・アカウントを消す）を足すときの手順と、アカウントを消す機能を足すときの注意（better-auth の既定では、ログインして 1 日以内なら、パスワードなしの要求でもアカウントが消えます）を書きました
- 前に作ったアプリは、自動では変わりません。同じ守りを手で足す手順は、`CHANGELOG.md` にあります

## 0.6.2 で変わったこと

- Cloudflare のアプリ（Cloudflare + SQLite・Cloudflare + PostgreSQL・`--platform`）の不具合を直しました。`cf` が送る匿名の使用状況を止める環境変数（`CF_SEND_TELEMETRY=false` と `DO_NOT_TRACK=1`）が、`pnpm dev`・`pnpm typecheck`・`pnpm build` のように turbo を通るコマンドでは、`cf` に届いていませんでした（turbo は、`turbo.json` に書いていない環境変数を、タスクに渡さないためです）。`turbo.json` の `globalPassThroughEnv` に、この 2 つを書いたので、届くようになります。AWS と Node.js のサーバのアプリは、この変更では変わりません
- 作られるアプリの `README.md` に、この 2 つが turbo を通っても届くことと、`pnpm dev` にほかの環境変数を渡したいときは、`turbo.json` の `dev` の `passThroughEnv` に、その名前を足すことを書きました
- 前に作ったアプリは、自動では変わりません。turbo を通っても止めたいなら、`turbo.json` の `"ui": "tui",` の次の行に、`"globalPassThroughEnv": ["CF_SEND_TELEMETRY", "DO_NOT_TRACK"],` を足します。確かめたこと・確かめていないことは、`CHANGELOG.md` にあります

## 0.6.1 で変わったこと

- Cloudflare のアプリ（Cloudflare + SQLite・Cloudflare + PostgreSQL・`--platform`）の、Cloudflare の CLI `cf` と、Vite のプラグイン `@cloudflare/vite-plugin` を、リリース候補版から正式版に上げました。`apps/api` と `apps/web` で、`cf` は `^1.0.0`（前は `^1.0.0-rc.7`）、`@cloudflare/vite-plugin` は `^2.0.0`（前は `^2.0.0-rc.8`）です。アプリが使っているコマンドと設定は、正式版でも同じなので、この変更は、ほかの所に触れていません。AWS と Node.js のサーバのアプリは、この変更では変わりません
- 公開から 1 日たっていない版は入れない、という pnpm の既定の決まりは、ゆるめていません。`pnpm-workspace.yaml` に、例外も書いていません。範囲はリリース候補版を含まず、そのうえで、入れてよい（公開から 1 日たった）いちばん新しい版を、pnpm が選びます。作ったアプリで、`cf` 1.0.0 と `@cloudflare/vite-plugin` 2.0.1 でも、`cf` 1.1.0 と `@cloudflare/vite-plugin` 2.0.3 でも、`pnpm e2e:web` が通りました
- Cloudflare のアプリの、公開の手順の不具合を直しました。`deploy.cf.mjs` は、`apps/api/.env.deploy` に `BETTER_AUTH_URL` と `WEB_ORIGIN`（`--platform` は `WEB_ORIGIN` だけ）を書き足して、サーバをもう一度公開します。GitHub Actions は、登録していない Variables を空の環境変数にして渡し、`cf deploy --secrets-file` は、同じ名前の環境変数で、ファイルの値を上書きするので、書き足した値が、空で上がるおそれがありました。書き足した値を、環境変数にも入れるようにしました。`test.mjs` が、`pnpm` と `cf` の代わりを置いて手順を動かし、ファイルと環境変数が食い違うと落ちます
- 見本の画面から、機械が作ったような飾りを消しました。ホーム: API から届いたあいさつを、ふつうの見出しの大きさにして、届き方の説明は出しません（作られるアプリの `README.md` に移しました）。空の状態: 1 行の文だけ（破線の枠・丸いアイコン・ボタンはなし）。ログイン: ボタンの上の、同じことを言う 1 行を消しました。失敗の文: HTTP の番号やサーバのログのことを書かず、スマホアプリのエラーの文頭の絵文字も消しました。検索や共有に出る説明は、アプリの名前を使った、ふつうの 1 文に。`--platform`: 紹介のページの料金は、3 枚のカードでなく、区切りの線で分けました。色は、もともと無彩色なので変えていません（`globals.css` の、使われていなかった暗い側の藍だけ、無彩色にしました）。作られるアプリの `CLAUDE.md` に、節「AI っぽい見た目を、避ける」を足しました（あとから AI が足す画面にも、同じ決まりが効きます）
- 前に作ったアプリは、自動では変わりません。`cf` を正式版に上げるなら、`pnpm update -r cf @cloudflare/vite-plugin` を流します。ほかの変更は、新しく作ったアプリと見比べてください。確かめたこと・確かめていないことは、`CHANGELOG.md` にあります

## 0.6.0 で変わったこと

- 作るアプリから、単体テストを外しました。なくなったもの: テストの見本（`apps/api/tests/`）・`vitest`（と、テストだけが使っていた `miniflare`）・`vitest.config.ts`・`test` のスクリプト・husky の pre-push と GitHub Actions の CI にあった `pnpm test`。理由は、確かめを、アプリを実際に動かして（E2E で）するようにしたためです。作られるアプリの `CLAUDE.md` と `README.md` に、そう書いてあります
- `pnpm score` が測る項目が、4 つになりました（簡潔さ・重複・要所の決まり・型と lint）。「テスト」の項目は、なくなりました。ほかの 4 つの項目の文と、点の式は、変えていません
- 作るアプリに、E2E（動きの確かめ）の土台を入れました。画面は Playwright（`e2e/web/`）で、アカウントを作る・ログインし直す・メモを足して消す流れと、ログインしていない人はログインの画面に送られ、API は 401 を返す確かめの 2 つです。`pnpm e2e:web` が、API と画面を自分で起こして流します（同じ番号で動いているものがあれば、それに繋がります）。スマホのアプリ（Expo があるときだけ）は Maestro で、`apps/mobile/.maestro/` に、アカウントを作る・メモを足して消す流れが入り、`pnpm e2e:mobile` で流します（Maestro は PC に入れる道具で、依存には入りません。入れ方は https://docs.maestro.dev/getting-started/installing-maestro ）。どちらも、husky と GitHub Actions では流さず、`--platform` のアプリには入りません（ログインがプラットフォームにあるため）
- 新しい ESLint の決まり `local/test-ids` を足しました。押す・入力する部品に ID が無いと落ちます。画面は `data-testid`、スマホは `testID` で、名前は同じ（`<画面>-<部品>`）です。スマホの `Button` には、`accessibilityLabel` も付きます。作られるアプリの `CLAUDE.md` に、この決まりと、節「動きの確かめ（E2E）」があります
- テストだけが使っていたものを、2 つ消しました: `apps/api/src/index.ts` の `createApp(open)`（スコープの部品は、`openScope` を直に呼びます）と、`apps/api/src/origins.ts` の `MOBILE_ORIGIN` の `export`
- 前に作ったアプリは、自動では変わりません。外すなら、`apps/api/tests/` と `test` のスクリプトを消し、`apps/api/package.json` から `vitest`（Cloudflare + SQLite では `miniflare` も）を外し、`tools/score.mjs` と `apps/api/src/limits.ts` の `SCORE_ITEMS` を、新しいものに替えます

## 0.5.1 で変わったこと

- Cloudflare のアプリ（Cloudflare + SQLite・Cloudflare + PostgreSQL・`--platform`）の `apps/api` に、Hono の公式の道具 `@hono/cli`（`hono` コマンド）を入れました。AI が、サーバを起こさずに、道の一覧を見たり（`hono routes`）、リクエストを送ったり（`hono request`）、登録 → メモを足す → 一覧 → 消す、のような流れを、Cookie を引き継いで流したり（`hono batch`）できます。作られるアプリの `CLAUDE.md` に、節「サーバを起こさずに確かめる」を足しました（前準備・`origin` のヘッダー・流れの例を、DB ごとに、そのまま貼って動く形で書いてあります）。`pnpm install` が peer の警告を出さないよう、`esbuild` も足しています。AWS と Node.js のサーバには、入れていません（`hono request` と `hono batch` が、サーバの DB に届かないためです）
- `hono diff` は、このアプリでは動きません（作る一時のフォルダから、リポジトリの一番上の `node_modules` が見えず、`vite` が見つからないため）。節には、使わないと書いてあります。確かめたのは `@hono/cli` 1.0.0 です。確かめたこと・確かめていないことは、`CHANGELOG.md` にあります

## 0.5.0 で変わったこと

- 作るときに、言語（日本語か English）を選べます（`--lang ja|en`。対話では、いちばん最初に聞き、`--yes` のときと端末につながっていないときは、パソコンの言語の設定で決めます）。質問・案内・エラー、作られるアプリの説明書き（`README.md`・`CLAUDE.md`・`AGENTS.md`）、コードの中の文（テストの題・道具の出力・git の確かめの文・workflow の名前・エラーの文）が、選んだ言語になります。画面の文言（`packages/i18n`）は、もともと日本語と英語の両方があるので、変わりません
- Node.js のサーバ + PostgreSQL + Docker（`--deploy node --docker-db`）で作ったアプリの `pnpm start` が動かなかったのを、直しました。「手元の DB を起こして、コマンドを流す」を、`apps/api` の `db:run`（PGlite か Docker）の 1 か所にして、`pnpm dev` と `pnpm start` が、これを通します
- 日本語で作ったアプリは、0.4.1 と、次の所だけが違います。PostgreSQL のアプリの `pnpm dev` と `pnpm start` の書き方（`db:run` を通します。動きは同じで、Docker の `pnpm start` だけが、上のとおり直りました）と、`README.md` と `CLAUDE.md` の、コードと合っていなかった数文の直しです
- npm のページの `README.md` を英語にしました。日本語は `README.ja.md` です

## 0.4.1 で変わったこと

- Hono を 5 に上げました（`hono ^5.0.0`。入る版は 5.0.0）。公開先の部品は、もう `@hono/*`（`@hono/aws-lambda`・`@hono/node-server`）を使っているので、書き換えたのは、5 で非推奨になった `createMiddleware`（`hono/factory`）を `defineMiddleware`（`hono/handler`）にした所だけです。サーバの応答は、前と同じです（Hono 4 のアプリと並べて、同じリクエストを送って比べました）
- すでに作ったアプリは、自動では上がりません。上げるときは、`hono` を `^5.0.0` に直し、`createMiddleware` を使っていれば `defineMiddleware`（`hono/handler`）に置き換えます

## 0.4.0 で変わったこと

- 依存の受け取り方を、[InferDI](https://inferdi.com) にしました。`apps/api/src/container.ts` の 1 か所に登録して、ルートは `c.var.di.get('notes')` で受け取ります。model は、DB を受け取って関数の束を返す形（`noteModel(db)`）で、ルートから直に import すると ESLint が止めます。リクエストごとにスコープを開いて閉じるつなぎは、`apps/api/src/scope.ts` の短いミドルウェアで、InferDI の Hono 用の部品は使いません（Hono の版に縛られないためです）。API の形（`AppType`）と応答は、変わりません
- テストで、1 つの部品だけを偽物にする道具（`apps/api/tests/app.ts` の `testApp`）と、その見本（`log.test.ts`）、スコープがリクエストごとに 1 回開いて 1 回閉じることを見る `scope.test.ts` を足しました
- `--platform`: プラットフォームを呼ぶ部品も登録し、定期実行（消された利用者の掃除）は、入口でスコープを開いて閉じます
- 作られるアプリの `CLAUDE.md` に、サーバで描くページの欄の注意を足しました（初めの値を入れた `<textarea defaultValue>` は、動き出すときに、入れた字が上書きされます）
- すでに作ったアプリには、自動では入りません。入れるときは、新しく作ったアプリの `apps/api` と見比べてください

## 0.3.2 で変わったこと

- このテンプレートのコードを、公開のリポジトリ（https://github.com/OotaShikou/create-hono-tanstack-start）に置きました。npm のページから、コード・変更の記録・不具合の報告先を開けます。作られるアプリの中身は、0.3.1 と同じです

## 0.3.1 で変わったこと

- サーバで描くページ（`ssr: false` にしないページ）の送信ボタンは、画面が動き出すまで押せません。開いた直後に押すと、ブラウザのふつうの送信になり、URL に `?` が付いて読み込み直され、入れた字が消えていました。そのページの欄は、動き出す前に入れた字が残る形にする決まりも、作られるアプリの `CLAUDE.md` と README に書きました
- `--platform`: プラットフォームの「メールを送れるか」（`GET /api/session` の `mail.ready`）を読み、`GET /api/me` に載せます。メールで知らせると画面に書く所は、送れないあいだ、「メールの送り元が、まだ設定されていないため、いまは、メールは送られません」と書く決まりです
- `--platform`: プラットフォームの「申し込みを受け付けているか」（`GET /api/plans` の `open`）を読みます。受け付けていないあいだは、紹介のページの料金とメモの上限の案内に「有料のプランは、準備中です」と書き、プランを変える案内には送りません。料金を読む道には、書き込みとは別の、読むだけの回数の制限の束縛を使う決まりも書きました
- ライセンスを MIT にしました（`LICENSE` を足しました）。このコマンドも、作られたアプリのコードも、自由に使えます

## 0.3.0 で変わったこと

- 公開先を 1 つ選ぶ形になりました（`--deploy cloudflare|aws|node`。以前の `--aws` と `--node` は使えません）。選んだ公開先のファイル・依存・コマンドだけが入ります
- DB を選べます（PostgreSQL か SQLite。AWS は PostgreSQL だけ）。手元の PostgreSQL は、PGlite（既定。何も入れずに動く）か Docker（`--docker-db`）です
- ログイン（better-auth。メールアドレスとパスワード）と DB（Drizzle）が入りました。見本として、ログインした人のメモ（一覧・追加・削除）が入っています
- Cloudflare は、公式の `cf` コマンドで動かします（wrangler は使いません）。公開は `pnpm deploy:cf` の 1 コマンドで、`main` に入ったときに公開する GitHub Actions も入ります
- 何も付けずに流すと、対話で選べます。`.` で、今のフォルダに作れます。作ったあと、`pnpm install` まで流します
- `--platform <名前>` で、共通のログインと課金を持つプラットフォームに聞くアプリを作れます
- コードの点数（目安）を測る `pnpm score` が入りました
- 開発中の確かめは、手元の husky（コミットと push の前）でします。GitHub Actions は、開発中の push と pull request では回りません（`main` に入ったときに回ります）

## 不具合・要望

[GitHub の Issues](https://github.com/OotaShikou/create-hono-tanstack-start/issues) へ書いてください。このコマンドの中身（作る手順・テンプレート・テスト）は、[リポジトリ](https://github.com/OotaShikou/create-hono-tanstack-start)にあります。直すときの注意は [DEVELOPMENT.md](https://github.com/OotaShikou/create-hono-tanstack-start/blob/main/DEVELOPMENT.md)、版ごとの変わったことと確かめたことは [CHANGELOG.md](https://github.com/OotaShikou/create-hono-tanstack-start/blob/main/CHANGELOG.md) にあります。

## ライセンス

MIT です（`LICENSE`）。このコマンドが作ったアプリのコードは、自由に使えます。作ったアプリには `LICENSE` を入れません（作った人のプロジェクトなので、ライセンスは作った人が決めます）。
