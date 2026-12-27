## 手元で動かす

用意するもの: Node.js 26 以上と、pnpm（`npm install -g pnpm`）。このアプリは、ログインを自分では持たず、プラットフォーム（my-platform。共通のログインと課金）に聞きます。**先に、プラットフォームも手元で起こしておきます**（画面 http://localhost:3200・サーバ http://localhost:8987。下の「ログインを設定する」）。

```bash
pnpm install
pnpm dev
```

- 画面: http://localhost:3000 （番号は `apps/api/src/limits.ts` の `WEB_PORT`。紹介のページが出ます。「無料で始める」か「ログイン」で、プラットフォームの画面へ移り、済むと `/notes` へ戻ります。ログインしていない人が `/notes` を開くと、プラットフォームのログインの画面へ移り、ログインすると、ここへ戻ります）
- 止めるときは、`pnpm dev` を動かしているターミナルで Ctrl+C を押します
- GitHub から取ってきたあとも、この 2 行で動きます。手元用の秘密を入れたファイルは git に入らず、取ってきた直後には無いので、無ければ `pnpm dev` が作ります（公開先の節の「手元で動かすとき」。`PLATFORM_SECRET` は空で作られます）
- 同じ PC の別のアプリと番号が重なるときは、`apps/api/src/limits.ts` の `WEB_PORT`（画面）と `API_PORT`（サーバ）を変えます。画面とサーバの番号と、サーバの URL の既定は、この 2 つから決まります。使われている番号のときは、黙ってずれずに、分かる文を出して止まります
- プラットフォームの番号が違うときは、同じファイルの `PLATFORM_WEB_PORT`（画面）と `PLATFORM_API_PORT`（サーバ）を、プラットフォームに合わせます
- DB の手元での動き方は、下の「Cloudflare の DB（D1）」の節の「手元の DB」にあります
- 公開するときに、持ち主の手が要ること（Cloudflare の値の登録など）は、下の「ログインを設定する」の「持ち主の作業」にあります

## できること

- `/` は、ログインなしで見られる、サーバで描く紹介のページです（見出し・説明・「無料で始める」・「ログイン」・料金・規約へのリンクだけの短い見本です。自分のアプリの言葉に書き換えます）。「無料で始める」は、プラットフォームのアカウント作成の画面へ送り、済むと、アプリの最初のページ（`/notes`）へ戻ります。ログインしている人が `/` を開くと、紹介のページを見せずに、`/notes` へ移ります。料金の値段と税の印は、アプリに写して持たず、プラットフォームから読んで出します（下の「つながり方」）
- ログインしていない人が、アプリの中のページ（`/notes`）を開くと、プラットフォームのログインの画面へ送られ、ログインすると元のページへ戻ります。ヘッダーに、プラットフォームのアプリの一覧・アカウントのページ・名前・ログアウトが出ます。ログアウトすると、紹介のページに戻り、「ログアウトしました」と知らせます（アカウントの作成・名前やパスワードの変更・アカウントを消す・課金は、プラットフォームの画面です）
- ログインした人が、自分のメモを足したり消したりできます（見本です。ここから作り足します。下の「作り足すとき」）。メモの数の上限は、プランで変わります（無料 3 件・ライト 10 件・スタンダード 20 件。これも見本です）
- プラットフォームでアカウントを消した人のメモは、1 日 1 回、このアプリからも消えます
- 画面は、二度押しで 2 回送らない・送信中の待ちの表示・欄のそばのエラー・成功の知らせ・消す前の確かめ・空の状態を、共通の部品でそろえてあります（下の「画面の共通の部品」）
- 画面の文言は日本語と英語で、ブラウザの言語に合わせます

## テンプレートについて

ここから下は、このアプリのもとになったテンプレート（create-hono-tanstack-start。`--platform` で作ったもの）の説明です。構成・決まり・作り足し方・公開の手順が書いてあります。アプリに合わせて、書き換えてかまいません。

TanStack Start と Hono RPC で作るアプリのテンプレートです。DB（Drizzle）が入っていて、ログインした人が自分のメモを足したり消したりできます。ログインとアカウントは、自分では持たず、プラットフォームに聞きます（下の「ログインを設定する」）。サーバの返す形を変えると、画面側の補完と型チェックもそのまま追いつきます。

## 入っているもの

| 場所                              | 中身                                                                                                               |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `apps/api`                        | サーバ。Hono + Drizzle。ログインはプラットフォームに聞く（`src/platform.ts`・`src/user.ts`）。Cloudflare の Worker |
| `apps/web`                        | 画面。TanStack Start + Tailwind CSS v4 + shadcn/ui。紹介のページ（`/`）とメモの画面（`/notes`）だけ                |
| `packages/rpc`                    | サーバを呼ぶ共通の入口。Hono RPC のクライアントと TanStack Query のフック                                          |
| `packages/i18n`                   | 画面の文言（日本語と英語）。英語のキーが足りないと型チェックで落ちる                                               |
| `tools/ts-diagnostic-filter`      | Hono RPC の深い型で出る見かけのエラー（TS2589）を、エディタの表示からだけ外す                                      |
| `tools/ensure-env.mjs`            | 手元用の秘密を入れたファイル（git に入らない）が無ければ、`pnpm dev` の前に作る                                    |
| `tools/workers-dev.mjs`           | 公開の手順が使う、`workers.dev` の URL から、同じアカウントの別の Worker の URL を決める部品                       |
| `.vscode/`                        | 保存したときの整形と ESLint、フォルダを開くと走る型チェックの watch                                                |
| `AGENTS.md` / `docs/rules.md`     | AI が毎回読む短い決まりと、触る所ごとの決まり（`CLAUDE.md` は 1 行）                                               |
| `@hono/cli`                       | サーバを起こさずに API を確かめる `hono` コマンド（下の「サーバを起こさずに確かめる」）                            |
| ESLint / Prettier / husky / turbo | 下の「コミットと push の前の確かめ」                                                                               |
| `.github/workflows/ci.yml`        | CI。`main` に入ったときだけ、`deploy.yml` が呼ぶ（GitHub Actions の無料の枠を、開発中に使わないため）              |
| `.github/workflows/deploy.yml`    | `main` に入ったら CI を流し、通ったときだけ `pnpm deploy:cf` を流す（下の「公開するとき」）                        |

部品の登録は `apps/api/src/container.ts`（InferDI）、画面の色は白黒の既定色で、端末のライト / ダークに合わせます。

**コミットと push の前の確かめ**（husky）: コミットの前は、型・staged のファイルの ESLint と Prettier（コメント・API と画面の境目も）・API キーや秘密の値の混入・schema（`apps/api/src/db/schema/`）を変えたのに migration を作って add していないこと、を止めます。push の前は、CI と同じ `pnpm check` を流し、画面か `packages` か `pnpm-lock.yaml` を触ったときだけ `pnpm check:routes` も流します（比べる先のブランチ〔`origin/HEAD` か `origin/main`〕が無い、最初の push などは、触ったかを見ずに全部）。

## ログインを設定する

ログインとアカウント・課金は、プラットフォーム（my-platform）が持ちます。このアプリには、ログインの画面も、ログインの表も、パスワードも置きません。

### つながり方

- **サーバ**: ログインが要るルートは `requireUser`（`apps/api/src/user.ts`）を通ります。受けた `Cookie` ヘッダーをそのまま付けて、プラットフォームの `GET /api/session` に聞きます（`apps/api/src/platform.ts` の `platformClient`。`apps/api/src/container.ts` に `platform` として登録してあり、`requireUser` は `c.var.di.get('platform')` で受け取ります）。公開した環境は Worker どうしの binding（`PLATFORM`。相手の名前は `apps/api/cloudflare.config.ts` の `PLATFORM_WORKER`）、手元は HTTP（`PLATFORM_API_PORT` の番号の `localhost`）で呼びます
  - 200 は通します。`{ user: { id, name, email }, plan, mail }` が、ルートの `c.get('user')`・`c.get('plan')`・`c.get('mail')` になります（`mail` は、メールの送り元が設定されているか `{ ready }`。無い・壊れているときは `{ ready: false }`）。プラットフォームが `Set-Cookie`（期限の延長）を返したら、そのまま、ブラウザへの応答に付けます
  - 401 は、そのまま 401 を返します。プラットフォームにつながらない・500・壊れた答えは、401 と区別して 503 を返し、ログに残します（画面が、プラットフォームの不調のときに、ログインへ送り返さないため）
  - 書き込みに `Origin` が付いているときは、`WEB_ORIGIN`（手元は `localhost`）だけを通します
- **画面**: `apps/web/src/routes/_app.tsx` が、`GET /api/me`（`user`・`plan`・`mail`・そのプランのメモの数の上限 `noteLimit`）で確かめます。401 なら、プラットフォームの `/login?redirect=<いまのページの絶対 URL>` へ `location.replace` で送り、ログインのあとは、元のページへ戻ります（`apps/web/src/lib/platform.ts`）。503 と通信の失敗は、送り返さず、エラーと「もう一度試す」を出します。ログインしても Cookie が届かないときに、送り返しを繰り返さないよう、送る前にブラウザの印（`sessionStorage` の `login-tried`。送った時刻を持ち、`LOGIN_BOUNCE_MS` の 30 秒だけ有効）を付け、30 秒のうちに戻ってきて、まだログインしていなければ、エラーを出します（ログインをやめて、あとで同じタブから開き直したときは、エラーにせず、もう一度ログインへ送ります）
- **紹介のページ**（`/`）: `apps/web/src/routes/index.tsx` と `components/landing-page.tsx`（と、同じ `landing-` で始まる部品）。サーバで本文を描くので、最初の HTML に文が入っています（日本語と英語。リクエストの `Accept-Language` で決まります）。「無料で始める」は `/login?mode=signup&redirect=<このアプリの絶対 URL>/notes`、「ログイン」は `mode` の無い同じ URL です（`apps/web/src/lib/platform.ts` の `useStartUrls`。このアプリの URL は、サーバでは受けたリクエストから、ブラウザでは `window.location.origin` で決めます）。ログインしている人（`GET /api/me` が 200）は、ブラウザで `/notes`（`AFTER_LOGIN_PATH`）へ送ります。サーバでは `GET /api/me` を呼びません。このアプリに入ったことのある人は、ブラウザの印（`localStorage` の `my-app.returning`）があるので、`<head>` の小さな script（CSP の nonce つき）が `<html data-returning>` を付けて本文を隠し（`apps/web/src/styles/landing.css`）、送る前に、紹介のページが一瞬見えることがありません。ログインしていないと分かったとき（401）と、4 秒たったときは、隠すのをやめます。ログアウトと 401 では、印を消します。ログアウトすると、`/` へ戻って「ログアウトしました」と知らせます
- **ヘッダー**: プラットフォームのアプリの一覧（`/apps`）・アカウント（`/account`）・名前・ログアウト（`/logout?redirect=<このアプリの / の絶対 URL>`）です。プラットフォームの画面の URL は、手元は `http://localhost:` と `PLATFORM_WEB_PORT`、公開は、ビルドのときの環境変数 `VITE_PLATFORM_URL` です（無いと、公開用のビルドが止まります）
- **プラットフォームのページへのリンクの、戻り先の印**: プラットフォームの `/account`・`/apps`・`/pricing` へのリンク（ヘッダーの「アカウント」「アプリの一覧」と、紹介のページの料金のリンク）には、`?from=<アプリの id>` を付けます。プラットフォームのページの上に「<アプリの名前>に戻る」が出て、元のアプリへ戻れます。URL は渡しません（好きな所へ飛ばされないため。戻り先は、プラットフォームが、自分の一覧から決めます）。アプリの id は `apps/api/src/limits.ts` の `PLATFORM_APP_ID` で、**このアプリを作ったときの名前**になっています。プラットフォームの一覧の id と違うときは、一覧の id に直します（違うと、「戻る」は出ません）。ログインへ送るリンクと、`/legal/*` には付けません（ログインの戻り先は `redirect` が決めます）。`#` つきのリンクは、`?from=…#…` の順にします
- **紹介のページの料金**: 値段・税の印（税込・税別）・出しているプラン（ライトがあるか）は、アプリに写して持たず、プラットフォームの `GET /api/plans`（下の「プラットフォームの側が守る約束」）から読みます。ブラウザから直に呼ばず、アプリのサーバ（`apps/api/src/plans.ts` と `routes/plans.ts`。ログインなしの道）を通します（画面の CSP の `connect-src` が、自分のサーバだけを通すため。プラットフォームの API の URL を、画面のビルドに教えなくて済みます）。サーバは、知っているプランの名前だけ残し（文字でない要素も、その要素だけ捨てます）、正の整数でない値段は「無し」にし、`open`（申し込みを受け付けているか）は、真偽の値のときだけ読み（無い・真偽でない値は `false`）、税の印が読めなければ、読めなかったことにします。読めた結果は 5 分控え、読めなかったときは 503 を返して、1 分は聞き直しません（`apps/api/src/limits.ts` の `PLANS_CACHE_MS`・`PLANS_RETRY_MS`・`PLANS_TIMEOUT_MS`）。成功の応答には `Cache-Control: public, max-age=300` を付けます。画面（`components/landing-pricing.tsx`）は、出しているプランごとのメモの数の上限（`NOTE_LIMITS`）を出し、有料の値段は、読めたときだけ出します。値段の枠は、「金額 + 税の印」の 2 行分の最低の高さにして、最初の HTML では空にし、読めても位置が跳ねないようにします。ライトは `plans` に入っているときだけ出します。読めないときは、短い文と、プラットフォームの `/pricing` へのリンクを出し、受け付けていない（`open` が `true` でない）と分かったときは、「有料のプランは、準備中です」を出します（値段は出します）。この道には、回数の制限の束縛を付けていません（見本には、束縛が入っていません）。公開するときは、回数の制限を付けます（束縛の分け方は、`docs/rules.md` の「Cloudflare」の節）
- **規約へのリンク**: 紹介のページの下に、プラットフォームの `/legal/terms`（利用規約）・`/legal/privacy`（プライバシーポリシー）・`/legal/tokushoho`（運営者。特定商取引法に基づく表記）へのリンクを出します（`components/legal-links.tsx`。行き先は `apps/web/src/lib/platform.ts` の `legalUrl`）。規約の中身は、プラットフォームが持ちます。ログインなしの相手に見せるページや、利用者がお金を払う前の画面を足したら、その下にも置きます（印刷するときに隠す作りにはなっていないので、出したくないときは、自分で隠します）
- **プランの上限**: `apps/api/src/limits.ts` の `NOTE_LIMITS`（無料 3 件・ライト 10 件・スタンダード 20 件）の 1 か所で決まり、`GET /api/me` の `noteLimit` が画面に届きます。上限に達すると、足すルートが 409 を返し、フック（`packages/rpc/src/features/notes/addNote.ts`）が、プランごとの案内にして、欄のそばに出します。案内は、申し込みを受け付けているとき（`packages/i18n` の `plan.noteLimit.open.<プラン>`）は、プランを変える方法つきで、受け付けていないとき（`plan.noteLimit.closed.<プラン>`。`open` が読めないときも）は、プランを変える案内を出さず、無料の人には「有料のプランは、準備中です」と書きます（行き止まりへ送らないため）。`PLANS` は、プラットフォームの `plan` と同じ名前（`free`・`light`・`standard`）にします。**`PLANS` に `light` が無いと、ライトの契約のある人は、無料として扱われます**（知らない名前が返っても、止めずに、無料として扱うためです。`apps/api/src/platform.ts` が、`plan` を `.catch('free')` で読み、プラットフォームの応答は、項目ごとに、知らない値を安全な既定で読みます）。数えてから足す作りなので、同時に何件も送られると、上限をわずかに超えることがあります（見本です。厳しく守るなら、足す 1 文の中で数えます）
- **利用者の id**: プラットフォームの `user.id`（文字列）です。表は、外部キーなしで持ちます（`notes.created_by`）。ログインの表は、このアプリにはありません
- **アカウントを消した人のデータ**: 1 日 1 回（`apps/api/cloudflare.config.ts` の `DELETED_USERS_CRON`。UTC の 18 時 = 日本時間の 3 時）、`apps/api/src/deletedUsers.ts` の `removeDeletedUsers`（`apps/api/src/worker.ts` の `scheduled` が、リクエストではないので、`openScope` で自分でスコープを開いて渡し、終わったら閉じます）が、プラットフォームの `GET /api/deleted-users?since=<ミリ秒>` を `Authorization: Bearer <PLATFORM_SECRET>` で呼び、返った人のメモを消します。1 回に最大 500 件（`DELETED_USERS_PAGE`）返るので、500 件返ったら、最後の `deletedAt` から続きを読みます。消すのは、90 人（`DELETED_USERS_CHUNK`）ずつ、まとめてです（`removeOfUsers`。D1 は、1 つの文に渡せる値が 100 個までで、1 人ずつだと、500 人の回が遅いため）。読んだ最後の時刻は、表 `platform_sync` に残し、次の日は、そこから 10 分（`DELETED_USERS_REWIND_MS`）戻して読みます（同じ時刻の記録が、500 件の境で読み落とされないため。同じ id が何度返っても、消す結果は同じです）。呼べなかった日は、何も消さず、位置も進めず、ログに残して、次の日にまた試します。自分の機能の表を足したら、その人のデータを消す呼び出しも、`removeDeletedUsers` に足します

### 手元で動かす

1. プラットフォームを手元で起こします（画面 `PLATFORM_WEB_PORT`・サーバ `PLATFORM_API_PORT`。手順は、プラットフォームの README）。番号が違うときは、`apps/api/src/limits.ts` の `PLATFORM_WEB_PORT` と `PLATFORM_API_PORT` を、プラットフォームに合わせます
2. プラットフォームの「アプリの一覧」に、このアプリの手元の URL（`http://localhost:` に `WEB_PORT` の番号を付けたもの）を載せます。載っていないと、ログインのあとに、ここへ戻れません
3. `pnpm dev` を流し、このアプリの手元の URL を開くと、プラットフォームのログインの画面へ移ります。アカウントを作ると、このページへ戻って入れます

手元の `localhost` の Cookie は、番号が違っても共有されるので、プラットフォームでログインすると、このアプリのサーバにも同じ Cookie が届きます。

`apps/api/.dev.vars` の `PLATFORM_SECRET` は、消された利用者の掃除を手元で試すときだけ要ります。プラットフォームの `apps/api/.dev.vars` の同じ名前の値を写して、`pnpm dev` を立ち上げ直します。掃除を 1 回動かすには、`pnpm dev` を動かしたまま、サーバ（`API_PORT`）の Local Explorer に POST します（`worker` は `apps/api/cloudflare.config.ts` の `name`。`scheduled` の中の `console.log` は、`pnpm dev` の画面に出ます）。

```bash
curl -X POST 'http://localhost:<API_PORT の番号>/cdn-cgi/local/explorer/api/local/scheduled?worker=my-app-api' \
  -H 'content-type: application/json' -d '{"cron":"0 18 * * *"}'
```

プラットフォームの名前（`my-platform`）は、次の所にあります。変えるときは、全部を同じ名前にします。

- `apps/api/cloudflare.config.ts` の `PLATFORM_WORKER`（サーバの名前。`my-platform-api`）
- `apps/api/src/limits.ts` の `PLATFORM_WEB_WORKER`（画面の名前。`my-platform-web`。公開の手順が、プラットフォームの画面の URL を決めるのに使います）
- `packages/i18n` の `auth.platformName` と `auth.platformHome`（ヘッダーに出す名前）

### 持ち主の作業

AI にはできない、持ち主の手が要ることです。はじめの公開に要るのは、次の 5 つです。

1. **Cloudflare の値を 2 つ、GitHub に登録する。** Cloudflare で、Workers Scripts の Edit と D1 の Edit の権限を付けた API トークンと、アカウント ID を作り、このリポジトリの **Settings** → **Secrets and variables** → **Actions** の **Secrets** に、`CLOUDFLARE_API_TOKEN`・`CLOUDFLARE_ACCOUNT_ID` として登録します（プラットフォームのリポジトリにも、同じ値を登録します）。登録されていないあいだは、`main` に入っても公開を飛ばします（CI だけ回ります）
2. **`PLATFORM_SECRET` を、プラットフォームと同じ値で登録する。** 同じ **Secrets** に、`PLATFORM_SECRET` として、プラットフォームの `PLATFORM_SECRET` と同じ値を登録します（手元から公開するときは、`apps/api/.env.deploy` の `PLATFORM_SECRET=` に書きます）。無いと、公開の手順は、書き方を言って止まります
3. **プラットフォームの側の、アプリの一覧に、このアプリを足す。** プラットフォームの側で足して、プラットフォームを公開し直します。足さないと、ログインのあとに、このアプリへ戻れません
4. **プラットフォーム → このアプリの順に、Actions の「Deploy to Cloudflare」→「Run workflow」を押す。** このアプリのサーバは、プラットフォームのサーバに Worker どうしでつなぐので、プラットフォームが先です。URL の変数は、登録しなくてかまいません（公開の手順が、公開先の `workers.dev` の URL から決めます）
5. **公開した URL を開いて、確かめる。** 公開した画面の URL は、Actions の記録の最後（`公開しました: …`）に出ます。開くと、プラットフォームのログインへ移り、アカウントを作ると、このアプリへ戻って入れるかを見ます

### 公開するとき

- 公開は、`pnpm deploy:cf`（手元）か、GitHub Actions（下の「Cloudflare に公開する」の「GitHub Actions で、main に入るたびに公開する」）です
- `PLATFORM_SECRET` は、`apps/api/.env.deploy`（手元）か GitHub の Secrets に、プラットフォームと同じ値で書きます。サーバの秘密として、Worker に入ります
- 公開先の URL は、`pnpm deploy:cf` が、公開した自分の `workers.dev` の URL（`<Worker の名前>.<アカウントの名前>.workers.dev`）から決めます。画面の URL（`WEB_ORIGIN`。`apps/api/.env.deploy` に書き足します）・サーバの URL（`VITE_API_URL`）・プラットフォームの画面の URL（`VITE_PLATFORM_URL`）です。後ろの 2 つは、画面のビルドに埋め込みます
- 独自のドメインにするときは、`workers.dev` から決められないので、`VITE_API_URL`・`VITE_PLATFORM_URL`（環境変数。Actions なら **Variables**）と、`WEB_ORIGIN`（`apps/api/.env.deploy`。Actions なら **Variables**）を、自分で書きます。プラットフォームの側の `COOKIE_DOMAIN`（Cookie を共有する親のドメイン）が、このアプリの URL を含むようにします
- `PLATFORM` の binding は、公開のときだけ付きます（手元では、HTTP で呼ぶため）。はじめの公開では、プラットフォームのサーバが先に無いと、`cf deploy` が止まります

### プラットフォームの側が守る約束

別の人が、自分のプラットフォームを作るときの一覧です。

- `GET /api/session`: ブラウザから受けた `Cookie` を付けて、アプリのサーバが呼ぶ（ブラウザからは呼ばない。公開した環境は Worker どうしの binding で呼ばれる）。ログインしていれば 200 で `{ "user": { "id": string, "name": string, "email": string }, "plan": "free" | "light" | "standard", "mail": { "ready": boolean } }`、していなければ 401 で `{ "error": "unauthorized" }`。`plan` は、有効な契約があればそのプラン（`light` か `standard`）、無ければ `free`。**アプリは、`light` を受けられるようにする**（`"free" | "standard"` の 2 つだけで厳しく検査していると、`light` が来たときに、ログインの確認が通らなくなる。知らない値は、無料として扱うのが、いちばん安全）。`mail` は、メールの送り元が設定されているか（`POST /api/mail` が `reason: "unconfigured"` を返さないか、と同じ判定）で、使わないアプリは無視してよく、アプリは、無い・壊れている・知らない値のときは `{ "ready": false }` として読む。セッションの期限を延ばすときは `Set-Cookie` を返してよい（アプリは、そのままブラウザへ返す）
- `/login?redirect=<アプリの絶対 URL>`: ログインの画面。済んだら `redirect` へ戻す。`redirect` は、アプリの一覧に載っているオリジンだけを通す
- `/login?mode=signup&redirect=<アプリの絶対 URL>`: アカウント作成の画面で開く（`mode` が無いときは、ログインの画面）。済んだら `redirect` へ戻す。紹介のページの「無料で始める」が使う
- `/logout?redirect=<アプリの絶対 URL>`: ログアウトして、`redirect` へ戻す
- `/account`: アカウントのページ（名前・パスワードの変更・アカウントを消す・プラン）。`/apps`: アプリの一覧。`/pricing`: 料金のページ。`/legal/terms`・`/legal/privacy`・`/legal/tokushoho`: 利用規約・プライバシーポリシー・運営者（特定商取引法に基づく表記）。どれも、アプリからリンクする。`/account`・`/apps`・`/pricing` は、`?from=<アプリの id>`（プラットフォームの一覧にあるアプリの id）が付いていると、ページの上に、そのアプリへ戻るリンクを出す（`from` に URL は受けない。知らない値・空・準備中のアプリには、何も出さない）
- `GET /api/plans`: 値段と、出しているプラン。ログインも合言葉も要らない。200 で `{ "open": boolean, "plans": ["free", "light"?, "standard"], "prices": { "light"?: 整数, "standard"?: 整数 }, "tax": "included" | "excluded" }`（`open` は、申し込みを受け付けているか。支払いの設定がそろっているときだけ `true`。アプリは、`true` 以外〔無い・知らない値も〕を、受け付けていないとして読み、有料のプランへ誘わず、「有料のプランは、準備中です」と書く。`light` は、ライトの契約が作られているときだけ入る。`prices` は、`plans` に入っているものだけで、どれが無くても、アプリは読める。`tax` は、金額の税の扱い）。アプリのサーバが呼ぶ（アプリの画面が直に呼ぶのではない）
- `GET /api/deleted-users?since=<ミリ秒>`: アカウントを消した利用者の一覧。`Authorization: Bearer <PLATFORM_SECRET>` が要る（合言葉は、プラットフォームとアプリが同じ値）。200 で `{ "users": [{ "id": string, "deletedAt": number }] }`。`since` より新しいものを、古い順に、1 回に最大 500 件。合言葉が無い・違うなら 401
- Cookie は、親のドメインで共有する（アプリの画面・サーバと、プラットフォームの画面・サーバが、同じ親のドメインの下にあること。手元は `localhost` で、番号が違っても共有される）
- 利用者の id は、`user.id`（文字列）で変わらないこと。アプリは、これを外部キーなしで持つ
- `GET /api/plan?user=<利用者の id>`: **要るアプリだけが使う、追加の約束です**（このテンプレートには、呼ぶコードは入っていません）。ログインなしの受け口（外のサイトから送られてくる道など。Cookie が無く、`GET /api/session` では聞けません）が、持ち主のプランの上限を見るための、サーバどうしの道です。`Authorization: Bearer <PLATFORM_SECRET>` が要ります（`GET /api/deleted-users` と同じ合言葉）。200 で `{ "plan": "free" | "light" | "standard" }`、その利用者が居なければ 404 で `{ "error": "user not found" }`。毎回聞くと遅く、プラットフォームが落ちたときに受け口まで止まるので、聞いた結果は DB の表（利用者の id・プラン・聞いた時刻）に 10 分ほど控え、10 分以内なら控えを使う作りにします（聞けなかったときは、控えか、無料として扱います。消すなど、取り返せないことには使いません）

### ログインなしの相手に見せるページに、制作者の屋号・ロゴ・色を出すとき

要るアプリだけが使う、追加の約束です（このテンプレートには、呼ぶコードは入っていません）。アプリが、自分の利用者（制作者）の、ログインなしの相手（制作者のクライアントなど）に見せるページを持つとき、そのページに、制作者の屋号・ロゴ・色を出すための決まりです。

- **プロフィールは、プラットフォームが持ち、アプリが聞きます。** 利用者本人が、プラットフォームのアカウントのページで、屋号（60 字まで）・ロゴ（PNG・JPEG・WebP のどれか。200 KB まで）・色（色相。0〜359 の整数）を決めます。アプリのサーバは、`GET /api/profile?user=<利用者の id>` を、`Authorization: Bearer <PLATFORM_SECRET>` で聞きます（`GET /api/plan` と同じ合言葉・同じ道筋）。200 で `{ "profile": { "name": 文字か null, "logoUrl": 文字か null, "hue": 数か null } }`、その利用者が居なければ 404、401・503・400 は、ほかの道と同じです。ログインしている人のページでは、`GET /api/session` の応答の `user` の隣に、同じ形の `profile` が付くので、聞き直しません。屋号が無い（`null`）ときは、アプリの今までの出し方で出します
- **聞いた結果は、10 分ほど控えます。聞けなかったときは、前の結果で出して、1 分は聞き直しません。時間切れは 1.5 秒です。** 相手に見せるページが、プラットフォームの不調で、止まったり遅くなったりしないためです
- **ロゴは、プラットフォームの `logoUrl` を、画面の `<img>` に直に入れず、アプリ自身のサーバを通して返します。** 取りに行く先は、利用者の id から作った、プラットフォームの `/api/logo/<利用者の id>` だけにし、PNG・JPEG・WebP のどれかだけを返し、プラットフォームの `Cache-Control` をそのまま付けます。プラットフォームの URL を、画面に渡しません（画面の CSP の `img-src` も、広げなくて済みます）。回数の制限は、読むだけの道向けの、ゆるい束縛にします
- **色は、色相だけを受け取り、明るさと濃さは、アプリが決めます。** 明るい見た目は `oklch(0.47 0.13 <色相>)` に、白に近い字。暗い見た目は `oklch(0.78 0.12 <色相>)` に、`oklch(0.2 0.03 <色相>)` の字にします（全部の色相で、字と地の濃さの比が 4.5 以上になる値です）。暗い見た目では、ロゴの下に、明るい台を敷きます（暗い色のロゴが、地に溶けて見えなくなるため）
- **制作者の屋号は、見る人が、その制作者のクライアントのページにだけ出します。** たとえば、制作者がクライアントのサイトに置いた問い合わせの受付が返す「送信しました」のページは、見る人が、クライアントのサイトの訪問者で、制作者の屋号を出すと、見知らぬ名前が出ます。そのようなページには、制作者の屋号を出さず、クライアントの側の名前を出します

### 知らせのメールを、プラットフォームから送らせるとき

要るアプリだけが使う、追加の約束です（`POST /api/mail` を呼ぶコードは、このテンプレートには入っていません。`GET /api/session` の `mail` は、読んで `GET /api/me` に載せています）。アプリが、利用者（制作者）に、メールで知らせたいとき（新しい依頼が来た・サイトが止まった、など）の決まりです。

- **送るのは、プラットフォームです。** アプリのサーバは、`POST /api/mail` に、`Authorization: Bearer <PLATFORM_SECRET>` と `content-type: application/json` を付けて、`{ "user": 利用者の id, "app": アプリの id, "subject": 200 字まで, "text": 4,000 字まで, "url": そのアプリの URL か null }` を送ります。宛先は、**その利用者のアカウントのメールアドレスだけ**です（本文に宛先を足しても、無視されます。迷惑メールの踏み台にしないため）。クライアントなど、ほかの人へは送れないので、画面の「メールで送る」（`mailto:`）で、制作者のメールソフトから送ります。メールの言語は、任意で付けた `Accept-Language` で決まります
- 応答は、200 で `{ "sent": true }` か `{ "sent": false, "reason"?: "off" | "limit" | "unconfigured" }` です（利用者がアカウントのページで止めている・1 日の通数の上限・送り元が未設定）。`sent: false` でも、道は止まらず、アプリは続けます。1 日の通数の上限は、全部のアプリで合わせた数なので、同じ知らせを、何度も頼まないようにします
- **メールで知らせると画面に書く所は、送れるかを見て書き分けます。** `GET /api/session` の `mail.ready`（このテンプレートでは、`GET /api/me` の `mail`）が `false` のあいだ（無い・壊れているときも）は、「メールの送り元が、まだ設定されていないため、いまは、メールは送られません」と書き、「メールでお知らせします」とは書きません。見本のメモには、メールの知らせが無いので、画面の部品は入っていません
- **待たせない・止めない。** メールを頼む呼び出しは、利用者への応答を返したあとに行い、失敗しても、アプリの本来の処理を止めず、ログに残します（握りつぶしません）
- **短い間に、同じ知らせを重ねて送らない。** 「前に頼んだ時刻」を持ち、「その時刻が、一定の時間より前のときだけ」という条件つきの UPDATE が、1 行更新できたときだけ頼みます（同時に何本来ても、1 通になります。先に読んで、あとで書く作りだと、同時の呼び出しで、2 通出ます）
- **最後に頼んだ結果を覚えて、設定の画面に出します。** 「送れた・止められている・上限・送り元が未設定・失敗」のどれかと、時刻です。設定の画面に「試しに送る」を置くと、利用者が、届くかを、自分で確かめられます

### プランごとの上限と、月の数え方

- 上限は、プラン（`free`・`light`・`standard`）ごとの数を、`apps/api/src/limits.ts` の 1 か所に置き、サーバの判定と、画面の案内が、同じ数を使います（見本は `NOTE_LIMITS`）。ログインした人のルートは `c.get('plan')`、ログインなしの受け口は、上の `GET /api/plan`（控えつき）で、プランを知ります
- **「今ある数」の上限と、「月に使った数」の上限は、数え方が違います。** 今ある数（メモの件数など）は、消せば減ってよい数なので、今の行を数えます。**月に使った回数（月に何回まで診断できる・月に何件まで受けられる、など）は、消しても減ってはいけません。** 今ある行を数えると、消して足し直すだけで、上限を、何度でも越えられます（実際に、あった不具合です）。月の数は、行を消しても減らない、専用の数え（月・利用者・数の表。足すたびに 1 つ増やし、減らさない）で持ち、足すときに、条件つきの UPDATE で、上限を越えないときだけ増やします

### 見本と本物を、ずらさない

紹介のページに、アプリの画面の見本（結果の画面を見せる飾りなど）を置くときは、**本物の部品と、本物の判定で作ります。** 見本のために、別の部品を作ったり、数字や文を、手で写したりすると、本物を直したときに、見本だけが古くなります。見本のデータだけを用意して、本物の画面の部品と、本物の判定の関数に通して出すと、本物を直せば、見本も一緒に直ります。このテンプレートの紹介のページには、見本の画面は入っていません。

### 確かめていないこと

- 本物の Cloudflare への公開（`pnpm deploy:cf`・GitHub Actions・`ready` の判定）。公開した環境での、Worker どうしの binding・親のドメインでの Cookie の共有（`workers.dev` を含む）・`PLATFORM_SECRET` を使った掃除
- Safari・Firefox・スクリーンリーダー・実際の日本語入力（日本語を語の途中で折らない `word-break: auto-phrase` は、Chromium で効きます。ほかのブラウザでは、見出しの `|` の区切り（`components/phrases.tsx`）で折ります）
- 公開した環境での、紹介のページ（サーバで描く HTML・CSP の nonce つきの script・`GET /api/me` の呼び出し・`GET /api/plans` の読み込み）。`GET /api/plan`・`GET /api/profile`・`POST /api/mail` を呼ぶコード（このテンプレートには入っていません。上の、追加の約束の節は、決まりを文で書いたものです）
- 本物のプラットフォームの `GET /api/session` の `mail`（ログインが要るので、確かめていません）
- 本物のプラットフォームと組み合わせて、ログインした流れを `hono batch` で流すこと（下の「サーバを起こさずに確かめる」）

## 見本（メモ）を自分の機能に置き換えるとき、触る所

見本のメモは、次のファイルに散らばっています。ログインのつなぎ（`apps/api/src/platform.ts`・`apps/api/src/user.ts`・`apps/api/src/container.ts` の `platform`・`apps/api/src/routes/me.ts`）と、スコープを開いて閉じるつなぎ（`apps/api/src/scope.ts`）と、サーバが起きたかを見る道（`apps/api/src/routes/health.ts`）は、見本ではないので残します。

- 表: `apps/api/src/db/schema/notes.ts`、`apps/api/src/db/relations.ts` の `notes`（直したら `pnpm db:generate`。まだ公開していなければ、`apps/api/migrations/` を消して `pnpm db:generate` で作り直してよい。手元の DB も、まっさらに戻す〔戻し方は「Cloudflare の DB（D1）」の「手元の DB」。古い migration が当たったままだと、新しい migration が落ちる〕。公開したあとは、古い migration は消さず、新しく足す）
- サーバ: `apps/api/src/models/note.ts`・`apps/api/src/resources/note.ts`・`apps/api/src/routes/notes.ts`、`apps/api/src/container.ts` の `notes`、`apps/api/src/index.ts` の `.route('/api/notes', …)`、`apps/api/src/limits.ts` の `NOTE_BODY_MAX`・`NOTE_ERRORS`・`NOTE_LIMITS`（プランごとの上限。`apps/api/src/resources/me.ts` の `noteLimit` も）
- アカウントを消した人の掃除: `apps/api/src/deletedUsers.ts` の `removeOfUsers` の呼び出しと、`apps/api/src/models/note.ts` の `removeOfUsers`（自分の機能の表に置き換える）
- フック: `packages/rpc/src/features/notes/`（`addNote.ts` のプラン上限の案内も）、`packages/rpc/src/index.ts` の export
- 画面: `apps/web/src/components/notes.tsx`、`apps/web/src/routes/_app/notes.tsx`（`<Notes />` を置く所と、`head` の題。ログインのあとに着くページ。`apps/web/src/lib/platform.ts` の `AFTER_LOGIN_PATH`）
- 文言: `packages/i18n/src/locales/ja/notes.ts`・`packages/i18n/src/locales/en/notes.ts`（と、それぞれの `index.ts` の `notes`）、`packages/i18n/src/locales/ja/plan.ts`・`packages/i18n/src/locales/en/plan.ts` の `noteLimit`、`packages/i18n/src/locales/ja/rpc.ts`・`packages/i18n/src/locales/en/rpc.ts` の `noteNotFound` と `actions` のメモの分、`packages/i18n/src/locales/ja/home.ts`・`packages/i18n/src/locales/en/home.ts` の `description`（紹介のページ以外のページの、検索や共有に出る、アプリの説明）
- 紹介のページ（`/`。サーバで本文を描く）: `apps/web/src/routes/index.tsx`（`head` の題・説明・OGP）・`apps/web/src/components/landing-page.tsx`（と、同じ `landing-` で始まる部品。料金は `landing-pricing.tsx`、値段を読む先は `apps/api/src/plans.ts`・`apps/api/src/routes/plans.ts`・`packages/rpc/src/features/plans/`）、文は `packages/i18n/src/locales/ja/landing.ts`・`packages/i18n/src/locales/en/landing.ts`（作る人が、自分のアプリの言葉に書き換える短い見本。`pricing`・`footer` も）
- 文書: この README の「入っているもの」「できること」「作り足すとき」、`docs/rules.md` のメモの言及

## 動きの確かめ（E2E）

単体テストは、入れていません。動きは、アプリを実際に動かして確かめます。

このアプリには、画面を通す確かめの見本は入っていません。ログインをプラットフォームに聞くので、アカウントを作るところから通す流れは、そのままでは成り立たないためです。足すときは、Playwright を使い、プラットフォームの代わりの小さなサーバ（`GET /api/session` と `GET /api/plans` に答えるだけ）を別の番号で起こして、`PLATFORM_API_PORT`（`apps/api/src/limits.ts`）をそこへ向けます。

確かめは、文言ではなく、ID で部品を探します（言語や言い回しを変えても、壊れないため）。押す・入力する部品には、`data-testid` を付けます。付け忘れは `pnpm lint`（ESLint の `local/test-ids`）が止めます（見る部品は `eslint.config.mjs` の `TEST_ID_PARTS`）。

## サーバを起こさずに確かめる

`docs/rules.md` の同じ名前の節の続きです。`hono` コマンド（`@hono/cli`）のリクエストは Vite を通り、`pnpm dev` と同じ形（手元の D1 と、`apps/api/.dev.vars` の秘密が入る）で動きます。入口の `apps/api/src/index.ts` は、引数に渡さなくてかまいません。

- `dev:env` は、`apps/api/.dev.vars` が無ければ作ります。`db:migrate:local` は、手元の D1（`apps/api/.cloudflare/state`。`pnpm dev` と同じもの）に migration を当てます（初回と、migration を足したあと）
- ログインした流れは、プラットフォームを起こし、ログインした Cookie を `-H 'cookie: 名前=値'` で渡して、`hono batch` で流します。書き込みの道には、`-H 'origin: http://localhost:3000'` も付けます（`http://localhost:` で始まれば、番号はどれでもかまいません）。`hono batch` の書き方は `hono batch --help`（`expect`・`save`・`--compact`）にあります。この流れは、本物のプラットフォームとの組み合わせでは、確かめていません
- `hono diff` は、`hono diff` が作る一時の作業フォルダから、リポジトリの一番上の `node_modules` が見えないので、動きません（vite は入っています）。変えたあとの確かめは、`hono request` と `hono batch` でします
