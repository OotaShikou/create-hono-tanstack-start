# スマホアプリ（Expo）

画面と同じ `@app/rpc` のフックと `@app/i18n` の文言を使うアプリです。画面と同じログイン（メールアドレスとパスワード。Google と GitHub は、サーバに設定を入れたときだけ）ができ、ログインした人のメモを足したり消したりできます。

## 動かす

サーバ（`pnpm dev`）を動かしたまま、別のターミナルで `pnpm dev:mobile` を流します。表示された QR を Expo Go で読みます（iOS シミュレータなら `i` を押します）。

## サーバの URL

`EXPO_PUBLIC_API_URL` で決めます。既定は、`http://localhost:` にサーバの番号（`apps/api/src/limits.ts` の `API_PORT`。既定は 8787）を付けたものです。

- iOS シミュレータ: 既定のまま届きます（`API_PORT` を変えたときも、追いつきます）
- Android エミュレータ: `localhost` の代わりに `10.0.2.2`（例: `http://10.0.2.2:8787`）
- 実機: PC の IP（例: `http://192.168.1.10:8787`）

変えるときは、`apps/mobile/.env` を作って、`EXPO_PUBLIC_API_URL=http://192.168.1.10:8787` のように 1 行書きます（`.env` は git に入りません）。例の 8787 は、`API_PORT` の番号に合わせます。

## ログインのしくみ

- サーバは better-auth の公式の Expo 向けの部品（`@better-auth/expo`）、アプリは `lib/auth-client.ts` の `expoClient` です
- ログインの Cookie は、スマホの安全な保管庫（SecureStore）に入ります。アプリを閉じて開き直しても、ログインしたままです。ログアウトすると消えます
- API を呼ぶときは、`App.tsx` の `configureRpc` が、保管庫の Cookie を `Cookie` ヘッダーに付けます（`credentials: 'omit'`。`include` だと、手で付けた Cookie とぶつかります）
- 画面の切り替えは `App.tsx` がします。ログインの確認中・ログインしていない（ログインの画面）・ログイン済み（メモの画面）・ログインの確認が通信で失敗した（やり直しのボタン）の 4 つです
- ログインの外に出たときに取得済みのデータを捨てる `clearRpcCache()` は、`useLayoutEffect` で呼びます。`useEffect` だと、同じ描画で出たログインの画面の取得を、始まったあとに破棄してしまい、画面が「読み込み中」のまま止まります

## scheme

`app.json` の `scheme` と、サーバが信頼する `apps/api/src/origins.ts` の `MOBILE_ORIGIN` は、同じ値（プロジェクトの名前）です。名前を変えるときは、両方を直します。

手元のサーバ（`localhost`）は、Expo Go の `exp://` も信頼します。公開したサーバは、アプリの scheme だけを信頼します。

## Google と GitHub でログインする

OAuth App は、画面と同じものを使います（`README.md` の「Google でログイン」と「GitHub でログイン」）。アプリはシステムのブラウザでログインの画面に行き、サーバがアプリの scheme（Expo Go では `exp://`）に戻します。サーバの URL がスマホから届かないと、戻れません。

## 確かめていないこと

- Google と GitHub の実際の往復（スマホのブラウザで各社のログインを済ませて、アプリに戻るまで）。サーバが認可の URL を返すところまでは、確かめています
- Android
- 実機
- Expo Go ではなく、ビルドしたアプリ（開発ビルド・本番）
