# CLAUDE.md

pnpm モノレポ。手順は README.md。

- `apps/api` … Hono + Drizzle（サーバ。ログインは、プラットフォームに聞く）
- `apps/web` … TanStack Start + Tailwind v4 + shadcn/ui
- `packages/rpc` … Hono RPC のクライアントと TanStack Query のフック（サーバを呼ぶ共通の入口）
- `packages/i18n` … 画面の文言（ja / en）
- `tools/ts-diagnostic-filter` … エディタで TS2589 だけを隠す tsserver プラグイン（tsc の結果は変えない）
- `tools/ensure-env.mjs` … 手元用の秘密を入れたファイル（`apps/api/.dev.vars`）が無ければ作る（`pnpm dev` の前に `dev:env` が呼ぶ）
- `tools/workers-dev.mjs` … 公開の手順が使う、`workers.dev` の URL から、同じアカウントの別の Worker の URL を決める

## 見本（メモ）を自分の機能に置き換えるとき、触る所

見本のメモとあいさつ（Hello World）は、次のファイルに散らばっている。ログインのつなぎ（`apps/api/src/platform.ts`・`apps/api/src/user.ts`・`apps/api/src/container.ts` の `platform`・`apps/api/src/routes/me.ts`・`apps/api/tests/routes.test.ts`）と、スコープを開いて閉じるつなぎ（`apps/api/src/scope.ts`・`apps/api/tests/scope.test.ts`）は、見本ではないので残す。

- 表: `apps/api/src/db/schema/notes.ts`、`apps/api/src/db/relations.ts` の `notes`（直したら `pnpm db:generate`。まだ公開していなければ、`apps/api/migrations/` を消して `pnpm db:generate` で作り直してよい。手元の DB も、まっさらに戻す（DB の節に戻し方がある。古い migration が当たったままだと、新しい migration が落ちる）。公開したあとは、古い migration は消さず、新しく足す）
- サーバ: `apps/api/src/models/note.ts`・`apps/api/src/resources/note.ts`・`apps/api/src/routes/notes.ts`、`apps/api/src/container.ts` の `notes`、`apps/api/src/index.ts` の `.route('/api/notes', …)`、`apps/api/src/limits.ts` の `NOTE_BODY_MAX`・`NOTE_ERRORS`・`NOTE_LIMITS`（プランごとの上限。`apps/api/src/resources/me.ts` の `noteLimit` も）
- アカウントを消した人の掃除: `apps/api/src/deletedUsers.ts` の `removeOfUsers` の呼び出しと、`apps/api/src/models/note.ts` の `removeOfUsers`（自分の機能の表に置き換える）
- サーバのテスト: `apps/api/tests/notes.test.ts`、`apps/api/tests/deletedUsers.test.ts`
- フック: `packages/rpc/src/features/notes/`（`addNote.ts` のプラン上限の案内も）、`packages/rpc/src/index.ts` の export
- 画面: `apps/web/src/components/notes.tsx`、`apps/web/src/routes/_app/notes.tsx`（`<Notes />` を置く所と、`head` の題。ログインのあとに着くページ。`apps/web/src/lib/platform.ts` の `AFTER_LOGIN_PATH`）
- 文言: `packages/i18n/src/locales/ja/notes.ts`・`packages/i18n/src/locales/en/notes.ts`（と、それぞれの `index.ts` の `notes`）、`packages/i18n/src/locales/ja/plan.ts`・`packages/i18n/src/locales/en/plan.ts` の `noteLimit`、`packages/i18n/src/locales/ja/rpc.ts`・`packages/i18n/src/locales/en/rpc.ts` の `noteNotFound` と `actions` のメモの分
- あいさつ（Hello World。ホーム画面の見本の名残）: `apps/api/src/routes/hello.ts`、`apps/api/src/index.ts` の `.route('/api/hello', …)`、`packages/rpc/src/features/hello/useHello.ts`、`apps/web/src/routes/_app/notes.tsx` の `Greeting`、`packages/i18n/src/locales/ja/home.ts`・`packages/i18n/src/locales/en/home.ts` の `caption`、`rpc.ts` の `fetchHello`
- 紹介のページ（`/`。サーバで本文を描く）: `apps/web/src/routes/index.tsx`（`head` の題・説明・OGP）・`apps/web/src/components/landing-page.tsx`（と、同じ `landing-` で始まる部品。料金は `landing-pricing.tsx`、値段を読む先は `apps/api/src/plans.ts`・`apps/api/src/routes/plans.ts`・`packages/rpc/src/features/plans/`）、文は `packages/i18n/src/locales/ja/landing.ts`・`packages/i18n/src/locales/en/landing.ts`（作る人が、自分のアプリの言葉に書き換える短い見本。`pricing`・`footer` も）
- 文書: `README.md` の「入っているもの」「できること」「作り足すとき」、この `CLAUDE.md` のメモの言及

## ログインはプラットフォームが持つ

- **ログインは、プラットフォーム（my-platform）が持つ。このアプリには、自前のログインの部品（画面・表・パスワード・Cookie の発行）を足さない。** サーバの `requireUser`（`apps/api/src/user.ts`）が、受けた Cookie をそのまま付けて、プラットフォームの `GET /api/session` に聞く（呼ぶのは `apps/api/src/platform.ts` の `platformClient` の 1 か所で、`apps/api/src/container.ts` に `platform` として登録してあり、`requireUser` などは `c.var.di.get('platform')` で受け取る。公開した環境は Worker どうしの binding `PLATFORM`、手元は `PLATFORM_API_PORT` の番号の HTTP）。200 は通す（`c.get('user')`・`c.get('plan')`・`c.get('mail')`。`mail` は、メールの送り元が設定されているか `{ ready }` で、無い・壊れているときは `{ ready: false }`）、401 は 401、つながらない・500・壊れた答えは 503（401 と区別する。画面が、プラットフォームの不調で、ログインへ送り返さないため）。プラットフォームの `Set-Cookie` は、そのままブラウザへの応答に付ける。
- **画面の見張り番は `apps/web/src/routes/_app.tsx`。** `GET /api/me` で確かめ、401 は、プラットフォームの `/login?redirect=<いまのページの絶対 URL>` へ `location.replace` で送る（`apps/web/src/lib/platform.ts`）。503 と通信の失敗は、送り返さず、エラーと「もう一度試す」を出す。送る前にブラウザの印（`sessionStorage` の `login-tried`。送った時刻を持ち、`apps/web/src/lib/platform.ts` の `LOGIN_BOUNCE_MS`（30 秒）だけ有効。印を読み書きする部品は `apps/web/src/lib/flag.ts`）を付け、30 秒のうちに戻ってきて、まだ 401 なら、エラーを出す（送り返しを繰り返さない。印を時間で切るのは、ログインをやめて、あとで同じタブから開き直したときに、エラーのまま残らないため）。ログアウトは、プラットフォームの `/logout?redirect=<このアプリの / の絶対 URL>` で、戻った紹介のページに「ログアウトしました」を出す（`apps/web/src/lib/signed-out.ts`）。プラットフォームの画面の URL は、手元は `PLATFORM_WEB_PORT`、公開は環境変数 `VITE_PLATFORM_URL`（ビルドで埋める。無いと、公開用のビルドが止まる）。Hono RPC の型には、ミドルウェアが返す 401・503 は入らないので、`useMe` の fetcher は `const status: number = res.status` で受ける。
- **紹介のページ（`/`）は、ログインなしで見られる、サーバで描くページ。** `apps/web/src/routes/index.tsx` の `ssr` は切らない（`_app` のほかのページは `ssr: false`）。サーバでは `GET /api/me` を呼ばない（`useQuery` は、サーバでは取りに行かない。取るのはブラウザだけ）ので、利用者の間でデータは混ざらない。「無料で始める」は、プラットフォームの `/login?mode=signup&redirect=<このアプリの絶対 URL><AFTER_LOGIN_PATH>`、「ログイン」は `mode` の無い同じ URL（`apps/web/src/lib/platform.ts` の `useStartUrls`。このアプリの URL は、サーバでは `getRequestUrl()`、ブラウザでは `window.location.origin`。`apps/web/src/lib/origin.ts`）。ログインしている人（`GET /api/me` が 200）は、`AFTER_LOGIN_PATH` へ送る（`apps/web/src/lib/signed-in-redirect.ts`）。このアプリに入ったことのある人は、ブラウザの印（`localStorage` の `<アプリ名>.returning`。`apps/web/src/lib/returning.ts`）があるので、`<head>` の小さな script（CSP の nonce つき）が `<html data-returning>` を付けて本文を隠し（`apps/web/src/styles/landing.css`）、送る前に、紹介のページが一瞬見えることがない。ログインしていないと分かったとき（401）と、4 秒たったときは、隠すのをやめる。ログアウトと 401 では、印を消す。
- **プランの上限は、`apps/api/src/limits.ts` の `NOTE_LIMITS` の 1 か所。** `GET /api/me` の `noteLimit` が画面に届く。上限に達したら、足すルートが 409 を返し（サーバは文を作らず、`NOTE_ERRORS.limit` のコードだけ）、フック（`packages/rpc/src/features/notes/addNote.ts`）が `plan.noteLimit.<open か closed>.<プラン>` の文にする（申し込みを受け付けていない、つまり `GET /api/plans` の `open` が `true` でないあいだ（読めないときも）は `closed`。プランを変える案内を出さず、無料の人には「有料のプランは、準備中です」と書く。行き止まりへ送らない）。`PLANS` は、プラットフォームの `plan` と同じ名前（`free`・`light`・`standard`）にする。`light` が無いと、ライトの契約のある人は、無料として扱われる（知らない名前は、止めずに無料として扱うため。`apps/api/src/platform.ts` が `plan` を `.catch('free')` で読む。プラットフォームの応答は、項目ごとに、知らない値を安全な既定で読む）。
- **利用者の id は、プラットフォームの `user.id`（文字列）。** 表は、外部キーなしで持つ（`notes.created_by`）。ログインの表は無い。
- **アカウントを消した人のデータは、1 日 1 回消す。** `apps/api/src/deletedUsers.ts` の `removeDeletedUsers`（`apps/api/src/worker.ts` の `scheduled` が、リクエストではないので、`openScope` で自分でスコープを開いて渡し、終わったら閉じる。時刻は `apps/api/cloudflare.config.ts` の `DELETED_USERS_CRON`）が、プラットフォームの `GET /api/deleted-users?since=<ミリ秒>` を `Authorization: Bearer <PLATFORM_SECRET>` で呼ぶ。1 回に最大 `DELETED_USERS_PAGE`（500）件なので、その数だけ返ったら、最後の `deletedAt` から続きを読む。消すのは、1 人ずつではなく、`DELETED_USERS_CHUNK`（90）人ずつ、まとめて（`removeOfUsers`。D1 は 1 つの文に渡せる値が 100 個までで、1 人ずつだと、500 人の回が遅い）。読んだ位置は表 `platform_sync` の `since`（最後の `deletedAt`）で、次の日は `DELETED_USERS_REWIND_MS`（10 分）戻して読む。同じ id が何度返っても、消す結果が同じになるようにする。自分の機能の表を足したら、その人のデータを消す呼び出しも足す。呼べなかった日は、何も消さず、位置も進めず、ログに残す（握りつぶさない）。
- **`GET /api/plan?user=<利用者の id>` は、要るアプリだけが使う、追加の約束（このひな形には、呼ぶコードは入っていない）。** ログインなしの受け口（外のサイトから送られてくる道など。Cookie が無く、`GET /api/session` では聞けない）が、持ち主のプランの上限を見るための、サーバどうしの道。合言葉は `GET /api/deleted-users` と同じ（`Authorization: Bearer <PLATFORM_SECRET>`）。200 は `{ plan }`、404 は `{ error: 'user not found' }`（その id の利用者が居ない）。毎回聞くと遅く、プラットフォームが落ちたときに受け口まで止まるので、聞いた結果は DB の表（利用者の id・プラン・聞いた時刻）に 10 分ほど控え、10 分以内なら控えを使う（聞けなかったときの扱いは、アプリが決める）。テスト用の代わり（`apps/api/tests/platform.ts`）は、呼ぶコードを足したときに、`/api/plan` にも答える形にする。
- **プラットフォームのページへのリンクには、`?from=<アプリの id>` を付ける。** 対象は `/account`・`/apps`・`/pricing` だけ（ヘッダーの「アカウント」「アプリの一覧」・紹介のページの料金のリンク）。ログインへのリンクと `/legal/*` には付けない（`#` つきは `?from=…#…` の順）。リンクは `apps/web/src/lib/platform.ts` の 1 つの関数で作る（URL を直に書かない）。id は `apps/api/src/limits.ts` の `PLATFORM_APP_ID`（作ったときのアプリの名前。プラットフォームの一覧の id と同じにする）。URL は渡さない（好きな所へ飛ばされないため）。
- **紹介のページの料金は、プラットフォームの `GET /api/plans` を、アプリのサーバ（`apps/api/src/plans.ts`・`apps/api/src/routes/plans.ts`）を通して読む。** 値段・税の印・申し込みを受け付けているか（`open`）を、文言や定数に写さない。ブラウザから、プラットフォームの API を直に呼ばない（CSP の `connect-src` が、自分のサーバだけを通すため）。サーバは、知らないプランの名前（文字でない要素も、その要素だけ）と、正の整数でない値段を捨て、`open` は真偽の値のときだけ読み（無い・真偽でない値は `false`）、税の印が読めなければ 503 にし、5 分控え、読めなかったときは 1 分は聞き直さない。画面は、値段の枠を「金額 + 税の印」の 2 行分の高さにして、最初の HTML では空にし、位置が跳ねないようにする。ライトは `plans` に入っているときだけ出す。読めないときは、短い文と `/pricing` へのリンクを出す。`open` が `true` でないと分かったときは、「有料のプランは、準備中です」を出す（値段は出す）。この道には、回数の制限の束縛を付けていない（見本には束縛が入っていない）。付けるときは、書き込みや送信の束縛とは別の、読むだけの束縛（例: 1 分に 120 回。鍵は `ip:<アドレス>`）にする（同じ束縛だと、紹介のページを続けて読み込むだけで、書き込みや送信の数を食う）。テストは `apps/api/tests/plans.test.ts`（代わりの `apps/api/tests/platform.ts` の `platformState` で、落ちている状態にする）。
- **規約へのリンク（`apps/web/src/components/legal-links.tsx`）は、紹介のページの下と、ログインなしの相手に見せるページの下に置く。** 行き先は、プラットフォームの `/legal/terms`・`/legal/privacy`・`/legal/tokushoho`（`apps/web/src/lib/platform.ts` の `legalUrl`。`from` は付けない）。
- **追加の約束（プロフィール・メール・月の上限）を使うときは、README の次の節を読んでから足す。** 呼ぶコードは、このひな形には入っていない（使わない部品を足さない）。「ログインなしの相手に見せるページに、制作者の屋号・ロゴ・色を出すとき」: `GET /api/profile` の結果は 10 分控え、聞けなければ前の結果で出して 1 分は聞き直さず、時間切れは 1.5 秒。ロゴは、プラットフォームの URL を画面に渡さず、アプリのサーバを通す。色は色相だけで、明るい見た目は `oklch(0.47 0.13 色相)`、暗い見た目は `oklch(0.78 0.12 色相)`。**制作者の屋号は、見る人が、その制作者のクライアントでないページ（クライアントのサイトの訪問者に見せるページ）には出さない。** 「知らせのメールを、プラットフォームから送らせるとき」: **メールで知らせると画面に書く所は、`mail.ready`（`GET /api/me` の `mail`）が `false` のあいだ、「メールの送り元が、まだ設定されていないため、いまは、メールは送られません」と書き、「メールでお知らせします」とは書かない。** `POST /api/mail` の宛先は利用者本人だけ。待たせない・失敗しても止めない・同じ知らせの連続は、条件つきの UPDATE で取れたときだけ送る・最後の結果を覚えて設定に出す。「プランごとの上限と、月の数え方」: **月に使った数は、行を消しても減らない専用の数えで持つ（今ある行を数えると、消して足し直すだけで、上限を越えられる）。** 「見本と本物を、ずらさない」: 紹介のページの見本は、本物の部品と、本物の判定で作る。
- **秘密は、手元が `apps/api/.dev.vars`、公開が `apps/api/.env.deploy`（と GitHub の Secrets）。** どちらも `PLATFORM_SECRET` で、**プラットフォームの側と同じ値**にする（掃除でプラットフォームに聞くときの合言葉）。`.dev.vars` は、無ければ `pnpm dev` が、空の値で作る（`tools/ensure-env.mjs`）。値を画面・ログ・コミットに出さない。
- **公開先の URL は、公開の手順（`deploy.cf.mjs`）が決める。** 公開した自分の `workers.dev` の URL から、画面の URL（`WEB_ORIGIN`）・サーバの URL（`VITE_API_URL`）・プラットフォームの画面の URL（`VITE_PLATFORM_URL`。`apps/api/src/limits.ts` の `PLATFORM_WEB_WORKER` の Worker）を決め、`WEB_ORIGIN` は `apps/api/.env.deploy` に書き足す。決められない（独自のドメインなどの）ときは、書き方を言って止まる。プラットフォームの Worker が、先に公開されている必要がある。
- **手元の確かめには、プラットフォームも起こす。** 画面 `PLATFORM_WEB_PORT`・サーバ `PLATFORM_API_PORT`（番号は `apps/api/src/limits.ts`）。プラットフォームの「アプリの一覧」に、このアプリの URL が載っていないと、ログインのあとに戻れない。
- **サーバのテストは、プラットフォームの代わり（`apps/api/tests/platform.ts`）を、`env` の `PLATFORM` に入れて流す。** 本物のプラットフォームには聞かない。`signedInCookie(メール, プラン)` が、ログインした Cookie を作る。1 つの部品だけ偽物にするときは `testApp({ notes: 偽物 })`（`apps/api/tests/app.ts`。見本は `log.test.ts`）。`GET /api/session` の `mail` は `platformState.mailReady`（既定は `false`）で、`GET /api/plans` の答えは `platformState.plansAnswer`（既定は `open: true`）で返す。
- **CORS は `apps/api/src/origins.ts` の `allowedOrigin`（`WEB_ORIGIN`・手元の `localhost` だけ）。** セキュリティのヘッダーは、サーバが `apps/api/src/securityHeaders.ts`、画面が `apps/web/src/routes/__root.tsx` の `headers`（CSP は nonce つき）。新しい接続先を呼ぶときは CSP の `connect-src` に足す。

## サーバを起こさずに確かめる

`hono` コマンド（`@hono/cli`）は、サーバ（`pnpm dev`）を起こさずに、`apps/api` の道の一覧を見たり、リクエストを送ったりする。API だけを確かめる（画面は見ない）。リポジトリの一番上で、`pnpm --filter @app/api exec hono …` と流す。入口の `apps/api/src/index.ts` は、引数に渡さなくてよい。リクエストは Vite を通り、`pnpm dev` と同じ形（手元の D1 と、`apps/api/.dev.vars` の秘密が入る）で動く。

```bash
pnpm --filter @app/api dev:env
pnpm --filter @app/api db:migrate:local
pnpm --filter @app/api exec hono routes --plain
pnpm --filter @app/api exec hono request /api/hello --compact
pnpm --filter @app/api exec hono request /api/notes --compact
```

- **前準備は 2 つ。** `dev:env` は、`apps/api/.dev.vars` が無ければ作る。`db:migrate:local` は、手元の D1（`apps/api/.cloudflare/state`。`pnpm dev` と同じもの）に migration を当てる（初回と、migration を足したあと）。
- **ログインは、プラットフォームに聞く。** `/api/me` と `/api/notes` は、受けた Cookie を、プラットフォームの `GET /api/session`（手元は `PLATFORM_API_PORT` の番号）に聞いて決める。プラットフォームを起こしていないと 503（`platform unavailable`）、起こしていて Cookie が無いと 401 になる。上の最後の行は、その確かめ。
- **ログインした流れは、Cookie を付けて `hono batch` で流す。** プラットフォームを起こし、ログインした Cookie を `-H 'cookie: 名前=値'` で渡す。書き込みの道には、`-H 'origin: http://localhost:3000'` も付ける（`http://localhost:` で始まれば、番号はどれでもよい）。`hono batch` の書き方は `hono batch --help`（`expect`・`save`・`--compact`）。この流れは、本物のプラットフォームとの組み合わせでは、確かめていない。
- **`hono diff` は、このひな形では動かない。** `vite is not installed in this project` と止まるが、vite は入っている（入れ直さない）。`hono diff` が作る一時の作業フォルダから、リポジトリの一番上の `node_modules` が見えないため。変えたあとの確かめは、`pnpm test` でする。
- 確かめたのは、`@hono/cli` 1.0.0。
