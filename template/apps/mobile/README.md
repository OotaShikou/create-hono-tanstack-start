# スマホアプリ（Expo）

画面と同じ `@app/rpc` のフックと `@app/i18n` の文言を使うアプリです。画面と同じログイン（メールアドレスとパスワード。Google と GitHub は、サーバに設定を入れたときだけ）ができ、ログインした人のメモを足したり消したりできます。色は `lib/theme.ts` の `colors` の 1 か所に置きます。

## 動かす

サーバ（`pnpm dev`）を動かしたまま、別のターミナルで `pnpm dev:mobile` を流します。表示された QR を Expo Go で読みます（iOS シミュレータなら `i` を押します）。

## サーバの URL

`EXPO_PUBLIC_API_URL` で決めます。既定は、`http://localhost:` にサーバの番号（`apps/api/src/limits.ts` の `API_PORT`。既定は 8787）を付けたものです。

- iOS シミュレータ: 既定のまま届きます（`API_PORT` を変えたときも、追いつきます）
- Android エミュレータ: `localhost` の代わりに `10.0.2.2`（例: `http://10.0.2.2:8787`）
- 実機: PC の IP（例: `http://192.168.1.10:8787`）

変えるときは、`apps/mobile/.env` を作って、`EXPO_PUBLIC_API_URL=http://192.168.1.10:8787` のように 1 行書きます（`.env` は git に入りません）。例の 8787 は、`API_PORT` の番号に合わせます。

## ログインのしくみ

- サーバは better-auth の公式の Expo 向けの部品（`@better-auth/expo`）、アプリは `lib/auth-client.ts` の `expoClient` です。`expoClient` の `cookiePrefix` は、サーバの `apps/api/src/auth.ts` の `advanced.cookiePrefix` と同じ値にします（ずれると、ログインの Cookie がスマホに残りません）
- ログインの Cookie は、スマホの安全な保管庫（SecureStore）に入ります。アプリを閉じて開き直しても、ログインしたままです。ログアウトすると消えます
- API を呼ぶときは、`App.tsx` の `configureRpc` が、保管庫の Cookie を `Cookie` ヘッダーに付けます（`credentials: 'omit'`。`include` だと、手で付けた Cookie とぶつかります）
- 画面の切り替えは `App.tsx` がします。ログインの確認中・ログインしていない（ログインの画面）・ログイン済み（メモの画面）・ログインの確認が通信で失敗した（やり直しのボタン）の 4 つです
- ログインの外に出たときに取得済みのデータを捨てる `clearRpcCache()` は、`useLayoutEffect` で呼びます。`useEffect` だと、同じ描画で出たログインの画面の取得を、始まったあとに破棄してしまい、画面が「読み込み中」のまま止まります

## scheme

`app.json` の `scheme` と、サーバが信頼する `apps/api/src/origins.ts` の `MOBILE_ORIGIN` は、同じ値（プロジェクトの名前）です。名前を変えるときは、両方を直します。

手元のサーバ（`localhost`）は、Expo Go の `exp://` も信頼します。公開したサーバは、アプリの scheme だけを信頼します。

## Google と GitHub でログインする

OAuth App は、画面と同じものを使います（`README.md` の「Google でログイン」と「GitHub でログイン」）。アプリはシステムのブラウザでログインの画面に行き、サーバがアプリの scheme（Expo Go では `exp://`）に戻します。サーバの URL がスマホから届かないと、戻れません。

## 動きの確かめ（Maestro）

アプリの画面を実際に操作して通す確かめです。`.maestro/notes.yaml` に、アカウントを作る・メモを足す・メモを消すまでの流れが入っています。部品は `id:` で探します（`testID` の値。ルートの `docs/rules.md` の「動きの確かめ（E2E）」）。

- 入れるもの: Maestro。PC に入れる道具で、このリポジトリの依存には入りません。入れ方は https://docs.maestro.dev/getting-started/installing-maestro にあります。Expo Go を入れて起動した iOS シミュレータ（Android エミュレータでも、`appId` を変えれば同じ形です）も要ります
- 流し方: サーバ（`pnpm dev`）と `pnpm dev:mobile`（Metro。番号は 8081）を動かしたまま、別のターミナルで `pnpm e2e:mobile`
- 見本は、Expo Go を開きます（`appId: host.exp.Exponent`、`openLink: exp://localhost:8081`）。ビルドした開発用のアプリで確かめるときは、`appId` をそのアプリの ID にして、`openLink` の代わりに `launchApp` を使います
- iOS の「パスワードを保存しますか?」の確認は、アプリの上に出て、アプリの部品が見えなくなります。流れの中で文言で探しているのは、この確認を閉じる 1 か所（`今はしない|Not Now`）だけです。ほかの言語のシミュレータでは、その文言を直します
- アカウントを消す機能は無いので、流すたびに、手元の DB にアカウントが 1 つ増えます（メモは、流れの中で消します）

## 確かめていないこと

- Google と GitHub の実際の往復（スマホのブラウザで各社のログインを済ませて、アプリに戻るまで）。サーバが認可の URL を返すところまでは、確かめています
- Android
- 実機
- Expo Go ではなく、ビルドしたアプリ（開発ビルド・本番）
- Maestro の流れを、Android エミュレータ・実機・ビルドしたアプリで流すこと
