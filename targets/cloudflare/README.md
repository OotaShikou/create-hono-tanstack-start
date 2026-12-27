## Cloudflare で動かす

手元の開発も公開も、公式の `cf` コマンドで動きます。

| 場所                           | 中身                                                                                      |
| ------------------------------ | ----------------------------------------------------------------------------------------- |
| `apps/api/src/worker.ts`       | サーバの、Cloudflare だけの入口。サーバのほかのコードは、どの公開先でも同じ               |
| `deploy.cf.mjs`                | Cloudflare に公開する一続きの手順（`pnpm deploy:cf`）。サーバの分は `apps/api/deploy.mjs` |
| `tools/run.mjs`                | 公開の手順が使う、コマンドを流し、失敗したら止める部品                                    |
| `.husky/pre-push`              | サーバ・`packages`・`tools`・`pnpm-lock.yaml` を触ったとき、サーバの公開の空実行も流す    |
| `.github/workflows/ci.yml`     | CI（`main` に入ったとき、`deploy.yml` が呼ぶ）。サーバの公開の空実行も確かめる            |
| `.github/workflows/deploy.yml` | `main` に入ったら CI を流し、通ったときだけ `pnpm deploy:cf` を流す                       |

公開の空実行は、Cloudflare のアカウントには触りません。`.husky/pre-push` は、比べる先のブランチが無い最初の push などでは、いつも流します。

### 手元で動かすとき

- サーバ: http://localhost:<API_PORT の番号>/api/health（画面とサーバの番号は、`apps/api/src/limits.ts` の `WEB_PORT` と `API_PORT` です。両方の Vite の設定が、ここから読みます）
- 手元用の秘密の値は `apps/api/.dev.vars` です（作るときに自動で入り、git には入りません）。無ければ `pnpm dev` が、でたらめな `BETTER_AUTH_SECRET` で作ります（作ったことは 1 行で出ます）。自分で書くなら、`apps/api/.dev.vars.example` を写して、`BETTER_AUTH_SECRET` に 32 文字以上のでたらめな文字列を入れます
- `apps/api/.dev.vars` を変えたら、`pnpm dev` を立ち上げ直します
- サーバの入口（`apps/api/src/worker.ts`）は、Cloudflare が付ける `cf-connecting-ip` を、利用者の IP として `CLIENT_IP_HEADER` で渡します（better-auth の手引きどおり。渡さないと、回数の制限が全員で 1 つになります）。手元の `cf dev` には `X-Forwarded-For` は付かず、`cf-connecting-ip` に `127.0.0.1` が付きます
- Google や GitHub でログインするときの callback URL は、手元なら `http://localhost:<API_PORT の番号>/api/auth/callback/google` と `…/github` です
- 画面の `preview`（`pnpm --filter @app/web preview`。本番の形のビルドを手元で見る）の番号は、`apps/api/src/limits.ts` の `CLOUDFLARE_PREVIEW_PORT`（`WEB_PORT` に 5790 を足した番号。`strictPort`）です
- `WEB_ORIGIN`（画面の URL）は、画面とサーバが別の Worker なので要ります。公開のときに、`pnpm deploy:cf` が `apps/api/.env.deploy` に書き足します
- `apps/api/cloudflare.config.ts` から、サーバの本体も読むファイル（`src/limits.ts` など）を import しません。`@cloudflare/vite-plugin` が、設定ファイルの読むファイルを開発サーバから隠す（`server.fs.deny`）ので、`pnpm dev` のサーバが `Failed to load url /src/limits.ts ... Does the file exist?` で起きず、拡張子なしで書くと、migration を当てる段で `Cannot find module` になります。設定ファイルに要る数は、直に書いて、`limits.ts` の定数とそろえます

### コマンド

| コマンド                                          | すること                                                                                                                                           |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm build`                                      | 公開用の画面をビルドする。公開したサーバの URL（`VITE_API_URL`）が要るので、公開の前は、そのままでは通らない（手元の確かめは、次の `build:local`） |
| `pnpm --filter @app/web build:local`              | サーバが `localhost`（`API_PORT`）の前提で画面をビルドする。公開はしない、手元の確かめ用                                                           |
| `pnpm deploy:cf`                                  | DB の用意と migration、サーバ、画面を、Cloudflare に公開する                                                                                       |
| `pnpm --filter @app/api exec cf deploy --dry-run` | サーバの公開の空実行。Cloudflare のアカウントには触らない                                                                                          |

## Cloudflare に公開する

Cloudflare の操作は、公式の [`cf` コマンド](https://developers.cloudflare.com/cf/)でします（依存に入っているので、入れ直す必要はありません）。画面とサーバは、別々の Worker として公開します。Worker の名前は、それぞれの `cloudflare.config.ts` の `name` で、サーバは `my-app-api`、画面は `my-app-web` です。

### 手元から公開する

[cloudflare-postgres] 先に、`apps/api/.env.deploy` の `DATABASE_URL=` に、公開先の PostgreSQL の接続文字列を書きます（下の「Cloudflare の DB（PostgreSQL）」の節の「Cloudflare で使う」）。

1. `pnpm --filter @app/api exec cf auth login` で Cloudflare にログインします
2. `pnpm deploy:cf` を流します

公開用の秘密の値は `apps/api/.env.deploy` です（作るときに、`BETTER_AUTH_SECRET` に公開用のでたらめな値が入ります。git には入りません）。

`pnpm deploy:cf` は、次のことを順にします。

1. DB を用意して、migration を当てます（名前が同じものがあればそれを使い、無ければ作ります）
2. サーバを公開します
3. 画面を、サーバの URL を埋め込んで公開します
4. はじめの 1 回だけ、公開先の URL（`WEB_ORIGIN` など）を `apps/api/.env.deploy` に書き足して、サーバをもう一度公開します。ここまで済むと、ログインできるようになります
5. 画面の URL を 1 行で出します

[cloudflare-sqlite] 手順 1 の DB は、D1 です（下の「Cloudflare の DB（D1）」の節の「Cloudflare で使う」）。
[cloudflare-postgres] 手順 1 の DB は、PostgreSQL で、Hyperdrive を通します（下の「Cloudflare の DB（PostgreSQL）」の節の「Cloudflare で使う」）。

2 回目からは、同じ `pnpm deploy:cf` だけで、コードと表の変更（migration）が入れ替わります。

気をつけること:

- 公開用の `BETTER_AUTH_SECRET` は、手元の `.dev.vars` とは別の値です。別の PC でこのリポジトリを取ってきたときは、新しく作らず、元の PC の `apps/api/.env.deploy` を写してください（値が変わると、ログインしている人が全員外れます）。ファイルが無いまま `pnpm deploy:cf` を流すと、書き方を言って止まります
- 独自のドメインにするときは、`apps/api/.env.deploy` の `BETTER_AUTH_URL`（サーバ）と `WEB_ORIGIN`（画面）を、その URL に書き換えて、`pnpm deploy:cf` をもう一度流します
- Google や GitHub でログインするなら、`GOOGLE_CLIENT_ID` と `GOOGLE_CLIENT_SECRET`、`GITHUB_CLIENT_ID` と `GITHUB_CLIENT_SECRET` も `apps/api/.env.deploy` に書いて、`pnpm deploy:cf` を流します
- ログインの試行の回数の制限（better-auth）は、公開した Worker で効き（上の「手元で動かすとき」の `cf-connecting-ip`）、手元の `cf dev` では効きません
- パスワードの計算（scrypt）は、手元の `cf dev` で、アカウント作成もログインも 65 ミリ秒ほど（Node.js と同じ）かかり、Cloudflare の無料プランは、1 回の要求の CPU 時間の上限が短い（10 ミリ秒）ので、超えて落ちるおそれがあります。[Workers の上限](https://developers.cloudflare.com/workers/platform/limits/)では、たまに超える分は見逃され、続けて超えると Error 1102（`Worker exceeded resource limits`）で止まります。ログインが落ちるようになったら、有料プランにします
- 手元の `cf dev` では、`curl` など Origin の無い POST は、Vite を通るときに `Sec-Fetch-Mode` が付くので、403（`MISSING_OR_NULL_ORIGIN`）になります（ブラウザは影響を受けません）
- 秘密の値を変えたときも、`apps/api/.env.deploy` を直して `pnpm deploy:cf` を流します。サーバだけなら `pnpm --filter @app/api run deploy --secrets-file .env.deploy`（`--secrets-file` を付けないと、秘密の値はそのままで、DB の用意と migration、コードの入れ替えだけ）、画面だけなら `VITE_API_URL=<サーバの URL> pnpm --filter @app/web run deploy`（`VITE_API_URL` が無いと、ビルドが止まります）です
- 形だけ確かめる空実行（`pnpm --filter @app/api exec cf deploy --dry-run`。ログインは要りません）は、ログインの情報を読まず、Cloudflare の API を呼ばず、資源も作りません。外に出るのは、匿名の使用状況と、1 日に 1 回までの `cf` の新しい版の問い合わせ（npm。CI では動きません）だけです
- `cf` の匿名の使用状況を止めるときは、環境変数 `CF_SEND_TELEMETRY=false`（か `DO_NOT_TRACK=1`）を付けます（`turbo.json` の `globalPassThroughEnv` にあるので、turbo を通るコマンドでも届きます）。turbo は、`turbo.json` に無い環境変数をタスクに渡さないので、`pnpm dev` にほかの環境変数を渡すときは、`turbo.json` の `dev` の `passThroughEnv` に、その名前を足します

### GitHub Actions で、main に入るたびに公開する

`.github/workflows/deploy.yml` が、`main` に入ったときと、Actions の「Deploy to Cloudflare」の **Run workflow** を押したときに、CI（`.github/workflows/ci.yml`）を流し、通ったときだけ `pnpm deploy:cf` を流します。開発中の push や pull request では、何も流れません（GitHub Actions の無料の枠を使わないため）。値が登録されていないあいだは、CI だけを流して、公開のジョブを飛ばします（`ready` のジョブ。飛ばしたことは、その実行の要約に出ます）。

リポジトリの **Settings** → **Secrets and variables** → **Actions** に、次を登録します。

- [cloudflare-sqlite] **Secrets** の `CLOUDFLARE_API_TOKEN` と `CLOUDFLARE_ACCOUNT_ID`: Cloudflare で、Workers Scripts の Edit と D1 の Edit の権限を付けた API トークンと、アカウント ID。この 2 つが登録されるまで、公開は飛ばされます
- [cloudflare-postgres] **Secrets** の `CLOUDFLARE_API_TOKEN` と `CLOUDFLARE_ACCOUNT_ID`: Cloudflare で、Workers Scripts の Edit と Hyperdrive の Edit の権限を付けた API トークンと、アカウント ID。この 2 つが登録されるまで、公開は飛ばされます
- **Secrets** の `BETTER_AUTH_SECRET`: ログインの情報を守る秘密の値。手元の `apps/api/.env.deploy` にある値を、そのまま登録します（別の値にすると、ログインしている人が全員外れます）。登録しないまま、上の 2 つの値だけを登録して流すと、公開のジョブは、何も公開せずに、登録のしかたを言って止まります（赤くなります）
- [cloudflare-postgres] **Secrets** の `DATABASE_URL`: 公開先の PostgreSQL の接続文字列
- **Variables** の `BETTER_AUTH_URL` と `WEB_ORIGIN`（独自のドメインにするときだけ）: サーバと画面の URL。`workers.dev` のままなら、登録しなくてかまいません（`pnpm deploy:cf` が、公開した Worker の URL から決めて、`apps/api/.env.deploy` に書き足します）

はじめの公開は、手元から `pnpm deploy:cf` を流すか、Actions の **Run workflow** を押します。

[cloudflare-sqlite] **GitHub の上で流したのは、ここまでです。** 確かめ（CI）と、値が無いときに公開を飛ばす所（`ready` の判定・`needs`）は、このテンプレートで作った Cloudflare + D1 のアプリを、非公開のリポジトリに入れて、本物の GitHub で流しました。値を渡しての公開と、本物の Cloudflare への公開は、まだ流していません（秘密の値の渡し方を含みます）。`--platform` で作ったアプリは、本物では流していません。
[cloudflare-postgres] **この組み合わせ（Cloudflare + PostgreSQL）は、GitHub の上で流したことが、まだありません。** 確かめ（CI）と、値が無いときに公開を飛ばす所（`ready` の判定・`needs`）は、DB が違う Cloudflare のアプリを、非公開のリポジトリに入れて、本物の GitHub で流しました。値を渡しての公開と、本物の Cloudflare への公開は、まだ流していません（秘密の値の渡し方を含みます）。
