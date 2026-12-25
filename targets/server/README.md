## Node.js で動かす

手元の開発も公開も、Node.js で動きます。手元では、画面（Vite）と API（Node.js）が別々に起き、画面の `/api` が API に回ります。
[node] 公開のときは、`apps/server` が、画面と API を 1 つにまとめた Node.js のサーバになります。
[aws] 公開のときは、`apps/server` が、画面と API を 1 つにまとめたサーバになり、Lambda 1 つとして動きます（入口は `apps/server/src/lambda.ts`。下の「AWS に公開する」）。
画面とサーバが同じ場所で動くので、CORS の設定も `VITE_API_URL` も要りません。

| 場所                      | 中身                                                                                                                                                             |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/api/src/dev.ts`     | 手元の開発の、API だけの入口。ファイルを直すと、API だけが自動で入れ替わる                                                                                       |
| `apps/web/vite.config.ts` | 手元の画面（Vite）の設定。`/api` を API に回す。サーバの URL は、いつも同じ場所の `/api` にする                                                                  |
| `apps/server`             | 公開のときの、画面と API をまとめたサーバ。`/api/*` は `apps/api` の Hono を呼び、`/assets/*` は画面の静的ファイルを返し、残りは画面（TanStack Start）が描きます |
| `.env`                    | 手元の秘密の値と設定。`pnpm dev` が読む                                                                                                                          |

### 手元で動かすとき

`pnpm dev` が、手元の DB と API と画面を起こします。

- 画面も API も http://localhost:3000 で開きます（API の確認は http://localhost:3000/api/health）。API は 8787 番で動いていて、画面の `/api` がそこへ回ります。番号は `apps/api/src/limits.ts` の `WEB_PORT`（画面。既定 3000）と `API_PORT`（API。既定 8787）で、画面の Vite の設定（`apps/web/vite.config.ts`）と API の入口（`apps/api/src/dev.ts`）が、ここから読みます。画面の番号が使われているときは、黙ってずれずに、分かる文を出して止まります
- API のファイルを直すと、API だけが自動で入れ替わります（起こし直す必要はありません）
- 8787 番がほかで使われているときは、`apps/api/src/limits.ts` の `API_PORT` を変えるか、一度だけなら `API_PORT=8788 pnpm dev` のように番号を付けます（環境変数のほうが先に効きます）。画面の回し先も一緒に変わります。`.env` には書かないでください（画面の設定は `.env` を読みません）
- 手元用の秘密の値は、リポジトリの一番上の `.env` にあります（作るときに自動で入り、git には入りません）。git に入らないので、GitHub から取ってきた直後には無いのですが、無ければ `pnpm dev` が、でたらめな `BETTER_AUTH_SECRET` と `BETTER_AUTH_URL` で作ります（作ったことは 1 行で出ます）。自分で書くなら、`.env.example` を `.env` に写して、`BETTER_AUTH_SECRET` に 32 文字以上のでたらめな文字列を入れます
- `.env` を変えたら、`pnpm dev` を立ち上げ直します
- `.env` の `BETTER_AUTH_URL` は、画面を開く URL で、手元では `http://localhost:3000` が入っています（上の「サーバが読む値」の表にある、入れないと `http://localhost:8787` になる既定は、これで上書きされます）。公開するときは、公開した URL に変えます。`.env` は `limits.ts` を読まないので、`WEB_PORT` を変えても、この行の番号は自動では変わりません。合わせなくても、メールアドレスとパスワードの登録とログインは動きます（手元では、`http://localhost` のどの番号の画面からも受けるためです）。ずれるのは、Google と GitHub のログインの戻り先（`<BETTER_AUTH_URL>/api/auth/callback/google` と `…/github`）です。Google や GitHub でログインするときは、`WEB_PORT` を変えたら、この行の番号も同じにします
- Google や GitHub でログインするときの callback URL は、手元なら `http://localhost:3000/api/auth/callback/google` と `http://localhost:3000/api/auth/callback/github` です

知っておくこと:

- 画面のビルドは `pnpm --filter @app/web build` で、`apps/web/dist` に出ます（`pnpm check:routes` も同じビルドです）。サーバの URL は空に決めてあるので、`VITE_API_URL` は要りません
- 公開のときに静的ファイルとして返すのは `/assets/*` だけです。ほかの置き場所のファイルを返したくなったら、`apps/server/src/app.ts` に足します
