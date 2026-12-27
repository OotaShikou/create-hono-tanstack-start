## 道具（`tools/`）

- `tools/ts-diagnostic-filter` … エディタで TS2589 だけを隠す tsserver プラグイン（tsc の結果は変えない）
- `tools/ensure-env.mjs` … 手元用の秘密を入れたファイル（`apps/api/.dev.vars`）が無ければ作る（`pnpm dev` の前に `dev:env` が呼ぶ）
- `tools/workers-dev.mjs` … 公開の手順が使う、`workers.dev` の URL から、同じアカウントの別の Worker の URL を決める
- `tools/deploy-ready.mjs` … 公開までに人がすること（GitHub のリポジトリ・`gh`・Secrets の登録）の、済み・まだを出す（`pnpm deploy:ready`。全部済みなら終了コード 0、まだがあれば 1）。`gh` には名前の一覧しか頼まず、値は読まない。見る項目は `tools/deploy-ready/*.json`

## ログインはプラットフォームが持つ

つながり方のくわしい形（応答の形・印・URL の組み立て・数）は、README の「ログインを設定する」にある。

- **ログインは、プラットフォーム（my-platform）が持つ。このアプリには、自前のログインの部品（画面・表・パスワード・Cookie の発行）を足さない。** `requireUser`（`apps/api/src/user.ts`）が、受けた Cookie を付けて、プラットフォームの `GET /api/session` に聞く（呼ぶのは `apps/api/src/platform.ts` の `platformClient` の 1 か所）。つながらない・500・壊れた答えは 503 にして、401 と分ける（プラットフォームの不調で、画面がログインへ送り返さないため）。
- **画面の見張り番は `apps/web/src/routes/_app.tsx`。** `GET /api/me` が 401 ならプラットフォームのログインへ送り、503 と通信の失敗は、送り返さずに、エラーと「もう一度試す」を出す（送り返しを繰り返さないための印は `apps/web/src/lib/flag.ts`。くわしくは README の「つながり方」）。ログアウトのあとの知らせは `apps/web/src/lib/signed-out.ts`。ミドルウェアが返す 401・503 は Hono RPC の型に入らないので、`useMe` の fetcher は `const status: number = res.status` で受ける。
- **紹介のページ（`/`。`apps/web/src/routes/index.tsx`）は、ログインなしで見られる、サーバで描くページ。** `ssr` は切らない（`_app` のほかのページは `ssr: false`）。サーバでは `GET /api/me` を呼ばない（`useQuery` は、サーバでは取りに行かない）ので、利用者の間でデータは混ざらない。ログインしている人は `AFTER_LOGIN_PATH` へ送る（`apps/web/src/lib/signed-in-redirect.ts`）。入ったことのある人に紹介のページを一瞬も見せないための印は `apps/web/src/lib/returning.ts`、このアプリの URL は、サーバでは `getRequestUrl()`、ブラウザでは `window.location.origin`（`apps/web/src/lib/origin.ts`）。
- **プランの上限は `apps/api/src/limits.ts` の `NOTE_LIMITS` の 1 か所。** 上限に達したら、足すルートは 409 と `NOTE_ERRORS.limit` のコードだけを返し、文はフック（`packages/rpc/src/features/notes/addNote.ts`）が作る（申し込みを受け付けていないあいだは、プランを変える案内を出さず、行き止まりへ送らない）。`PLANS` は、プラットフォームの `plan` と同じ名前（`free`・`light`・`standard`）にする（`light` が無いと、ライトの契約のある人が、無料として扱われる）。
- **利用者の id は、プラットフォームの `user.id`（文字列）。** 表は、外部キーなしで持つ（`notes.created_by`）。ログインの表は無い。
- **アカウントを消した人のデータは、1 日 1 回消す**（`apps/api/src/deletedUsers.ts` の `removeDeletedUsers`）。1 回に最大 500 件（`DELETED_USERS_PAGE`）返るので、500 件返ったら、最後の `deletedAt` から続きを読む。次の日は 10 分（`DELETED_USERS_REWIND_MS`）戻して読む（500 件の境で、同じ時刻の記録を読み落とさないため）。自分の機能の表を足したら、その人のデータを消す呼び出しも足す。同じ id が何度返っても、消す結果が同じになるようにする。呼べなかった日は、何も消さず、位置も進めず、ログに残す（握りつぶさない）。
- **プラットフォームの `/account`・`/apps`・`/pricing` へのリンクには、`?from=<アプリの id>`（`apps/api/src/limits.ts` の `PLATFORM_APP_ID`。プラットフォームの一覧の id と同じにする）を付け、ログインへのリンクと `/legal/*` には付けない。** リンクは `apps/web/src/lib/platform.ts` の 1 つの関数で作り、URL を直に書かない。URL は渡さない（好きな所へ飛ばされないため）。
- **紹介のページの料金は、プラットフォームの `GET /api/plans` を、アプリのサーバ（`apps/api/src/plans.ts`・`apps/api/src/routes/plans.ts`）を通して読む。** 値段・税の印・申し込みを受け付けているか（`open`）を、文言や定数に写さず、ブラウザからプラットフォームの API を直に呼ばない（CSP の `connect-src` が、自分のサーバだけを通すため）。この道に回数の制限の束縛を付けるときは、書き込みや送信の束縛とは別の、読むだけの束縛（例: 1 分に 120 回。鍵は `ip:<アドレス>`）にする（同じ束縛だと、紹介のページを読み込むだけで、書き込みや送信の数を食う）。
- **規約へのリンク（`apps/web/src/components/legal-links.tsx`）は、紹介のページの下と、ログインなしの相手に見せるページの下に置く**（行き先は `apps/web/src/lib/platform.ts` の `legalUrl`。`from` は付けない）。
- **追加の約束（`GET /api/plan`・プロフィール・メール・月の上限）を使う機能は、README の「ログインを設定する」の当たる節を読んでから足す**（呼ぶコードは、このテンプレートには入っていない。使わない部品を足さない）。**制作者の屋号は、見る人が、その制作者のクライアントでないページには出さない。** **メールで知らせると画面に書く所は、`mail.ready`（`GET /api/me` の `mail`）が `false` のあいだ、送られないと書き、「メールでお知らせします」とは書かない。** **月に使った数は、行を消しても減らない専用の数えで持つ**（今ある行を数えると、消して足し直すだけで、上限を越えられる）。紹介のページの見本は、本物の部品と、本物の判定で作る。
- **秘密は、手元が `apps/api/.dev.vars`、公開が `apps/api/.env.deploy`（と GitHub の Secrets）。** どちらも `PLATFORM_SECRET` を、**プラットフォームの側と同じ値**にする（掃除でプラットフォームに聞くときの合言葉。`.dev.vars` は、無ければ `pnpm dev` が空の値で作る）。値を画面・ログ・コミットに出さない。
- **公開先の URL（`WEB_ORIGIN`・`VITE_API_URL`・`VITE_PLATFORM_URL`）は、公開の手順（`deploy.cf.mjs`）が、公開した自分の `workers.dev` の URL から決める**（決められない独自のドメインなどでは、書き方を言って止まる）。プラットフォームの Worker が、先に公開されている必要がある。
- **手元の確かめには、プラットフォームも起こす**（画面 `PLATFORM_WEB_PORT`・サーバ `PLATFORM_API_PORT`。番号は `apps/api/src/limits.ts`）。プラットフォームの「アプリの一覧」に、このアプリの URL が載っていないと、ログインのあとに戻れない。
- **CORS は `apps/api/src/origins.ts` の `allowedOrigin`（`WEB_ORIGIN`・手元の `localhost` だけ）。** セキュリティのヘッダーは、サーバが `apps/api/src/securityHeaders.ts`、画面が `apps/web/src/routes/__root.tsx` の `headers`（CSP は nonce つき）。新しい接続先を呼ぶときは CSP の `connect-src` に足す。

## サーバを起こさずに確かめる

`hono` コマンド（`@hono/cli`）で、サーバを起こさずに API を確かめる（リポジトリの一番上で流す。`pnpm dev` と同じ手元の D1 と `apps/api/.dev.vars` を使う）。

```bash
pnpm --filter @app/api dev:env && pnpm --filter @app/api db:migrate:local
pnpm --filter @app/api exec hono routes --plain
pnpm --filter @app/api exec hono request /api/health --compact
pnpm --filter @app/api exec hono request /api/notes --compact
```

`/api/me` と `/api/notes` は、受けた Cookie を、プラットフォームの `GET /api/session`（手元は `PLATFORM_API_PORT` の番号）に聞くので、プラットフォームを起こしていないと 503（`platform unavailable`）、起こしていて Cookie が無いと 401 になる。ログインした流れは README の「サーバを起こさずに確かめる」。`hono diff` は、このテンプレートでは動かない（`vite is not installed in this project` と出るが、入れ直さない）。

## 動きの確かめ（E2E）

- **単体テストは書かない。動きは、アプリを実際に動かして確かめる。**
- **このアプリには、画面を通す確かめの見本は入っていない**（ログインをプラットフォームに聞くので、アカウントを作るところから通す流れは、そのままでは成り立たないため）。足すときの作りは README の「動きの確かめ（E2E）」。
- **確かめは、ID で部品を探し、文言で探さない**（言語や言い回しで壊れるため）。部品の ID（`data-testid`）は、lint が見る（上の「画面の部品にはテスト ID（E2E 用の ID）を付ける」）。
