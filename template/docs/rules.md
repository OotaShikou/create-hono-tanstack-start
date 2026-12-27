# 決まり

「どこでも」と、触る所の節だけを読む。手順とくわしい説明は README.md（下の「README の『…』」はその節）。見本のメモを置き換えるときは、README の「見本（メモ）を自分の機能に置き換えるとき、触る所」。

## どこでも

- **`docs/plan.md` があるときは、`docs/playbook.md` のとおりに進める。** `docs/plan.md` は、何を作るかを渡された紙（`pnpm g plan "<何を作るか>"` で作る）。
- **コメントは書かない**（ESLint の `local/no-comments`。`pnpm lint:fix` で消える）。説明は名前・構造・README に逃がす。CSS / YAML は ESLint が見ないので手で確かめる。
- **型検査は `tsconfig.base.json`（`strict`・`noUncheckedIndexedAccess`・`verbatimModuleSyntax`）で通す。** 添字の結果は `undefined` を確かめてから使い、型だけの import は `import type`。
- **同じ式を 2 回書かない。** 画面の骨格は `components/center-screen.tsx`、失敗の表示は `components/error-text.tsx`。上限などの定数は `apps/api/src/limits.ts`（何も import しないファイル）に置き、サーバの zod と画面の `maxLength` が同じ値を使う。
- **失敗を握りつぶさない。** 空の `catch`、`if (error) return` だけの分岐、`void promise` の投げっぱなしは使わない（`await` していない Promise は ESLint が止める）。`ErrorText` で見える形に出す。
- **秘密の値を書かない。** API トークン・秘密の値・公開した URL はコミットしない。DB などの ID は秘密ではないので、設定に書いてよい。

## 道具（`tools/`）

- `tools/ts-diagnostic-filter` … エディタで TS2589 だけを隠す tsserver プラグイン（tsc の結果は変えない）
- `tools/ensure-env.mjs` … 手元用の秘密のファイル（git に入らない）が無ければ、`pnpm dev` の前に作る
- `tools/deploy-ready.mjs` … 公開までに人がすること（GitHub のリポジトリ・`gh`・公開先ごとの Secrets と Variables の登録）の、済み・まだを出す（`pnpm deploy:ready`。全部済みなら終了コード 0、まだがあれば 1）。`gh` には名前の一覧しか頼まず、値は読まない。見る項目は `tools/deploy-ready/*.json`（公開先ごと。無い公開先は、公開の道が無い）

## サーバ（`apps/api`）

- **API は 3 層に分ける。** `models/<entity>.ts` は DB の読み書きと判定だけ（DB に触るのはここだけ。`noteModel(db)` のように関数の束を返し、クラスは使わない）、`resources/<entity>.ts` は API に出す形だけ、`routes/<name>.ts` は zod で確かめ、model を `c.var.di.get('notes')` で受け取って呼び、resource を `c.json` するだけ（境目を越える import は ESLint が止める）。ステータスコードの分岐は routes に置く（RPC クライアントの型になるため）。
- **新しい API は、README の「作り足すとき」の「API を足す」の順に足す**（model → `src/container.ts` → resource → route → `src/index.ts` の `.route()` → `packages/rpc` のフックと export）。
- **一覧・足す・直す・消すの CRUD は、手で書く前に `pnpm g crud <名前> <項目>:<型> …`。** 表・migration・API・フック・画面・E2E（`e2e/web/`）を、見本のメモと同じ形と同じ共通の部品で出す（道具は、アプリの中でなく、`create-hono-tanstack-start` のパッケージの中）。型は `string`・`text`・`integer`・`date`・`boolean` の 5 つで、型の後ろに `?` を付けると任意の項目（`boolean` には付けられない。必須の項目が 1 つ以上要る）。ほかの型・ナビへのリンクは、出たコードを直す（README の「作り足すとき」）。
- **依存（model・外の API を呼ぶ部品など）は `apps/api/src/container.ts` の 1 か所に登録し、ルートでは `c.var.di.get('…')` で受け取る**（[InferDI](https://inferdi.com)。README の「作り足すとき」の「依存を足す」）。モジュールの一番上で、`env` や `db` を持つ部品を作らない。リクエストではない入口（定期実行など）は、`openScope(env)` で自分でスコープを開き、終わったら `await scope.dispose()` で閉じる。
- **model の `where` に `undefined` を渡さない（Drizzle の RQB v2）。** 型は通るのに、実行時に `Unexpected 'undefined' in filter value` で落ちる（`where: undefined` も）。条件を飛ばすなら `drizzle-orm` の `EmptyFilter`（`where: { id: id ?? EmptyFilter }`）か、条件の形ごと分ける（`EmptyFilter` は全部を返すので、利用者ごとの絞り込みには使わない）。
- **ログインが要るルートは `requireUser`（`apps/api/src/user.ts`）を通す。** 利用者ごとのデータは、model に利用者の id を渡して絞り、ほかの人のものは、あることを知らせずに 404 を返す。新しいルートは、ログインなしで 401 になることを `e2e/web/guard.spec.ts` に足す。
- **`GET /api/health`（`apps/api/src/routes/health.ts`）は見本ではない**（サーバが起きたかを見る道で、`e2e/web/playwright.config.ts` の `webServer` が待つのに使う）。メモを外すときも残す。
- **サーバのコードは、どの公開先でも動く形に保つ。** `apps/api/src` では、公開先だけの型や API を、公開先ごとの入口のファイル以外に書かない。設定の値は `c.env`（`apps/api/src/bindings.ts`）から読む。
- **Hono は 5（`hono ^5`）。** 公開先の名前がついた部品（`hono/aws-lambda` など）は、5 で `hono` の外に出たので、`@hono/*` のパッケージを使う。エラーを受けるのは `apps/api/src/index.ts` の `app.onError` の 1 か所（`Error` でない値の throw も渡る）。`c.json(undefined)` のように JSON にできない値を渡すと、例外になる。
- **失敗の記録に、DB に渡した値を載せない。** 失敗は `console.error(error)` で丸ごと出さず、`logFailure`（`apps/api/src/log.ts`）を通す（Drizzle のエラーの文には、SQL と、DB に渡した値が入りうるため）。500 の応答と記録は `app.onError` の 1 か所（`c.error` を見るミドルウェアでは、Hono の既定の丸ごとの出力を止められない）。
- **入力の間違い（400）の文は、サーバで作らない**（1 つの言語にしかできないため）。サーバは `apps/api/src/limits.ts` のコード（`NOTE_ERRORS`）を返し、フック（見本は `packages/rpc/src/features/notes/addNote.ts` の `ADD_NOTE_ERRORS`）が `t()` の文にする（README の「作り足すとき」の「入力の間違いを返す」）。
- **手元の番号は `apps/api/src/limits.ts` の `WEB_PORT`（画面）と `API_PORT`（サーバ）の 1 か所。** サーバの URL の既定（`DEFAULT_API_URL`・`apps/api/src/origins.ts`）もここから決まるので、番号をほかのファイルに書かない（重なったら、ここだけを変える）。サーバの URL は `DEFAULT_API_URL` と `configureRpc` の 1 か所。手元の DB が使う番号は、ここに無い（README の「手元で動かす」が指す、手元の DB の節に、番号がある所の一覧がある）。
- **セキュリティのヘッダーは両側に。** サーバは `apps/api/src/securityHeaders.ts` と CORS（`apps/api/src/origins.ts`。`WEB_ORIGIN`・`BETTER_AUTH_URL` の origin・手元の `localhost` だけ）、画面は `apps/web/src/routes/__root.tsx` の `headers`（CSP は nonce つき）。新しい接続先を呼ぶときは CSP の `connect-src` に足す（別のオリジンに応答のヘッダーを読ませるときは、README の「作り足すとき」）。

## サーバを呼ぶ所（`packages/rpc`）

- **型は Hono RPC の推論だけで足りる。** サーバは `@hono/zod-validator` の `zValidator` で入力を確かめ、クライアントは `InferRequestType<RpcClient[...]>['json' | 'param' | 'query']` と `Awaited<ReturnType<typeof fetcher>>`。エンティティの型を手で書かない。
- **データの取得は TanStack Query だけ。** 取得は `useQuery` + モジュールの fetcher（200 以外は `rpcError` で throw）、書き込みは `useMutation` + `mutate(input, { onSuccess })`、invalidate は query key の隣の `invalidateXxx`。応答の status を全部分けて比べると `res` が `never` になって型が落ちるので、先に `const { status } = res` で取り出す（見本は `deleteNote`）。
- **オフラインでは、読み込みも書き込みも、溜めずにすぐ失敗させる**（`packages/rpc/src/query.tsx` の `networkMode: 'always'`。README の「画面の共通の部品」）。
- **書き込みの失敗は、必ず画面に出る**（`MutationCache` がトーストで出す）。**画面の中にすでに理由を出している書き込みのフックだけ、`meta: INLINE_ERROR` を付ける**（二重に出さない）。付けたら、サーバを止める・500・429 で、理由が 1 つだけ出ることを確かめる。

## 画面（`apps/web`）

- **画面は、API を `@app/rpc` のフックからだけ呼ぶ。** `apps/web/src` での `@app/api`・`hono/client` の import と、`packages/rpc` での `@app/api` の値の import（型と、定数だけの `@app/api/limits` は可）は、ESLint が止める。
- **ログインの外に出たときは、取得済みのデータを捨てる**（`apps/web/src/routes/_app.tsx` の `clearRpcCache`。次にログインした人に、前の人のデータを見せないため）。
- **画面の文言はコードに書かない。** `packages/i18n/src/locales/<ja|en>/<section>.ts` にキーを足して `t('section.key')` で引き（部品は `useTranslation()`、サーバで動かないモジュールは `@app/i18n` の `t`）、ja を足したら en も同じ形で足す。サーバで描くページの文言を直したら、`pnpm dev` を起こし直す。
- **言語は、サーバではリクエストの `Accept-Language`、ブラウザではサーバが出した `<html lang>` で決める。** サーバで描く所の文は、モジュールの `t` でなく、`useTranslation()` か `head` の `match.context.i18n` の `t` で引き、共有の i18next の言語を、リクエストの途中で切り替えない（README の「作り足すとき」の「言語の決め方」）。
- **画面の部品にはテスト ID（E2E 用の ID）を付ける。** 画面のいちばん外の要素と、押す・入力する部品に `data-testid`（`<画面>-<部品>`。小文字の英数字とハイフン。欄のエラーは `<id>-error`、ヒントは `<id>-hint`）。付け忘れは ESLint の `local/test-ids` が止める（部品を足したら、`eslint.config.mjs` の `TEST_ID_PARTS` に名前を足す）。
- **ログインの画面（`components/login-form.tsx`）のテスト ID は、`login` と `login-<部品>`**（`login-submit` は、`/login?mode=signup` では `login-sign-up` に替わる）。
- **サーバを呼ぶ画面は `ssr: false`。** `packages/rpc` の QueryClient は 1 つを使い回すので、サーバで描くと利用者の間でデータが混ざる。
- **画面は Tailwind のユーティリティだけ。** 大きさと動きの定義は `globals.css` だけ。`apps/web/src/components/ui/` と `routeTree.gen.ts` は生成物なので、手で直さない。
- **shadcn の部品は `yes n | pnpm --filter @app/web exec shadcn add <名前>` で足す**（AI が流すシェルでは、`--yes` でも上書きの問いで止まり、`< /dev/null` だと黙って何も足さない）。足したら `git diff apps/web/package.json` を見て、npm の `cn` が増えていたら、README の「作り足すとき」の「部品を足す」のとおりに直す。
- **React のフックの規則は ESLint（`react-hooks`）が止める**（`apps/web/src` と `packages/rpc/src`）。

## ログイン（better-auth）

- **ログインは better-auth**（`apps/api/src/auth.ts`。設定・回数の制限・Cookie の名前は README の「ログインを設定する」）。`createAuth(env)` は `container.ts` の `auth` を `c.var.di.get('auth')` で受け取る。サインインと失敗の文言は `@app/rpc`（`useSignInForm`・`failureOf`・`sessionFailure`）に任せ、失敗はエラーのコードで見分ける（文では見分けない）。新しい入口のファイルには、利用者の IP の入るヘッダーの名前（`CLIENT_IP_HEADER`）を渡す（回数の制限が効くため）。
- **ログインの口（better-auth が HTTP に出す入り口）は、使うものだけ開ける。** 使わない口は `apps/api/src/auth.ts` の `CLOSED_PATHS`、残す口は `e2e/web/auth-surface.spec.ts` の `KEPT` に入れる（口が要る機能を足すときは `KEPT` へ移す。better-auth を上げて口が増え、`pnpm e2e:web` が落ちたら、どちらかに入れる。`CLOSED_PATHS` に入れる前に、道〔kebab-case〕とメソッド名〔camelCase〕の両方で、アプリが呼んでいないことを `grep` する）。README の「ログインを設定する」の「ログインの口」。
- **アカウントを消す機能を足すときは、パスワードの無い要求を断る**（better-auth の既定では、ログインして 1 日以内なら、パスワードなしでも消える。断り方は README の「ログインを設定する」）。

## スマホ（`apps/mobile`）

- **スマホアプリ（`apps/mobile`）は、画面と同じ `@app/rpc` のフックと、同じログイン（better-auth の `@better-auth/expo`）を使い、ESLint の決まりも画面と同じ。** 部品には、画面の同じ部品と同じ値の `testID`（例: `login-email`）と、押せる部品には読み上げ用の `accessibilityLabel`（画面と同じ `t()` のキー）を付ける。`scheme` と `cookiePrefix` はサーバとそろえ、色は 1 か所に置く（`apps/mobile/README.md`）。
- **スマホアプリ（`apps/mobile`）で、ログインの外に出たときの `clearRpcCache()` は、`useLayoutEffect` で呼ぶ。** `useEffect` だと、同じ描画で始まったログインの画面の取得を破棄してしまい、画面が「読み込み中」のまま止まる。

## 画面の共通の部品

画面（`apps/web/src`）を作る・直す前に、README の「画面の共通の部品」を読む。同じ役の部品を新しく作らない。

部品: `useOnce`・`SubmitButton`・`FormField`・`useFormError`・`notify`・`INLINE_ERROR`・`ConfirmBox`・`useDisclosure`・`useDiscardGuard`・`DiscardConfirm`・`useDraft`・`DraftForm`・`DeleteConfirm`・`EmptyState`・`RowsPlaceholder`・`ErrorText`・`LoadError`・`Loading`・`pressed`・`titleMeta`・`useDocumentTitle`・`AppBrand`・`APP_MARK_HREF`・`PAGE_WIDTH`・`TEXT_LINK`
パスワード欄は `PasswordInput`。

- **書き込みの送信は `useOnce`（`lib/once.ts`）で包む。** TanStack Query の `isPending` は次の描画まで true にならず、素早い 2 回目の押下や Enter の連打で、2 回送られる。
- **サーバで描くページ（`ssr: false` にしないページ）の欄は、動き出す前に入れた字が残る形にする。** 送信ボタンは、動き出すまで押せない `SubmitButton`（動き出す前に押すと、ブラウザのふつうの送信になり、入れた字が消える）。欄は React に値を持たせず、`name` を付けて `FormData` から読む（持たせると、動き出した最初の再描画で、入れた字が空に戻る）。初めの値を入れた `<textarea defaultValue>` は、React 19 が入れた字を初めの値で上書きするので、最初は空にして、動き出したあと、空のままなら入れる。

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

## 動きの確かめ（E2E）

- **単体テストは書かない。動きを足した・変えたら、その動きを通す E2E を、足す・直す。** 画面は `e2e/web/`（Playwright。`pnpm e2e:web`。見本と流し方は README の「動きの確かめ（E2E）」）。
- **スマホ（`apps/mobile`）は `apps/mobile/.maestro/`（Maestro。`pnpm e2e:mobile`）。** 部品は `id:`（`testID`）で探し、待ちは `extendedWaitUntil`。文言で探すのは、iOS の「パスワードを保存しますか?」を閉じる 1 か所だけ（用意と流し方は `apps/mobile/README.md`）。
- **E2E は、ID で部品を探し、文言で探さない**（言語や言い回しで壊れるため）。画面は `getByTestId`。待ちは、決まった秒数でなく、画面の状態で（`expect(…).toBeVisible()`）。
- **確かめのデータは、でたらめな名前で作る**（メールアドレスは `e2e/web/shared.ts` の `newEmail()`。サーバの URL とパスワードも、同じファイルから import する。アカウントを消す機能は無いので、E2E で作ったアカウントは手元の DB に残る。メモは E2E の中で消す）。
- **`pnpm e2e:web` は、起きているサーバと画面を使い、無ければ起こす**（ほかのアプリが同じ番号で動いていると、そちらに繋がる）。**E2E は、時間がかかるので、push の前の確かめと CI では流さない。**

## 確かめる

```bash
pnpm check           # 型・ESLint（警告でも落ちる）・Prettier をまとめて
pnpm check:routes    # 画面をビルドし、routeTree.gen.ts がずれていないか
pnpm score           # コードの点数（目安。4 項目・合格点 80）。--json で機械向け
pnpm e2e:web         # 画面の E2E（動きを足した・変えたときに。時間がかかる）
pnpm e2e:mobile      # スマホの E2E（Maestro などが要る）
```

AI がコードの点を付けるときは、`pnpm score --json` の結果をそのまま使う。項目の文・合格点・式（`apps/api/src/limits.ts` の `SCORE_ITEMS`・`SCORE_TARGET`・`scoreOf`）と `tools/score.mjs` は、採点の共通の基準なので、変えない。

開発中の確かめは手元の husky（何を止めるかは README の「入っているもの」）。GitHub の CI は `main` に入ったときだけ回る（GitHub Actions の無料の枠を、開発中に使わないため）。
