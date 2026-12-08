## Cloudflare で動かす

手元の開発も公開も、公式の `cf` コマンドで動きます。Node.js は 26.12 以上が要ります（`cf` コマンドが求めます）。

| 場所                           | 中身                                                                                                                                                                                                               |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `apps/api/src/worker.ts`       | サーバの、Cloudflare だけの入口。サーバのほかのコードは、どの公開先でも同じ                                                                                                                                        |
| `deploy.cf.mjs`                | Cloudflare に公開する一続きの手順（`pnpm deploy:cf`）。DB の用意と migration、サーバ、画面の順に公開する。サーバの分は `apps/api/deploy.mjs`                                                                       |
| `tools/run.mjs`                | 公開の手順（`deploy.cf.mjs`・`apps/api/deploy.mjs`）が使う、コマンドを流し、失敗したら止める部品                                                                                                                   |
| `apps/api/vitest.config.ts`    | 空の設定。`vite.config.ts` の Cloudflare のプラグインを、vitest に読ませないため                                                                                                                                   |
| `.husky/pre-push`              | push の前に、サーバ（`apps/api`）・`packages`・`tools`・`pnpm-lock.yaml` を触ったとき（比べる先のブランチが無い、最初の push などは、いつも）に、サーバの公開の空実行（Cloudflare のアカウントには触らない）も流す |
| `.github/workflows/ci.yml`     | CI（`main` に入ったとき、下の `deploy.yml` が呼ぶ）。サーバの公開の空実行（Cloudflare のアカウントには触らない）も確かめる                                                                                         |
| `.github/workflows/deploy.yml` | `main` に入ったら CI を流し、通ったときだけ `pnpm deploy:cf` を流す（下の「GitHub Actions で、main に入るたびに公開する」）                                                                                        |

### 手元で動かすとき

- サーバ: http://localhost:8787/api/hello（画面とサーバの番号は、`apps/api/src/limits.ts` の `WEB_PORT` と `API_PORT` です。両方の Vite の設定が、ここから読みます）
- 手元用の秘密の値は `apps/api/.dev.vars` にあります（作るときに自動で入り、git には入りません）。git に入らないので、GitHub から取ってきた直後には無いのですが、無ければ `pnpm dev` が、でたらめな `BETTER_AUTH_SECRET` で作ります（作ったことは 1 行で出ます）。自分で書くなら、`apps/api/.dev.vars.example` を `apps/api/.dev.vars` に写して、`BETTER_AUTH_SECRET` に 32 文字以上のでたらめな文字列を入れます
- `apps/api/.dev.vars` を変えたら、`pnpm dev` を立ち上げ直します
- サーバの入口（`apps/api/src/worker.ts`）は、Cloudflare が付ける `cf-connecting-ip` を、利用者の IP として `CLIENT_IP_HEADER` で渡します（better-auth の手引きどおりです）。これで、ログインの試行の回数の制限が、利用者の IP ごとに数えられます（渡さないと、全員で 1 つになります）。手元の `cf dev` には `X-Forwarded-For` は付かず、`cf-connecting-ip` に `127.0.0.1` が付きます
- Google や GitHub でログインするときの callback URL は、手元なら `http://localhost:8787/api/auth/callback/google` と `http://localhost:8787/api/auth/callback/github` です（8787 は `API_PORT` の番号です）
- 画面の `preview`（`pnpm --filter @app/web preview`。本番の形のビルドを手元で見る）の番号は、`apps/api/src/limits.ts` の `CLOUDFLARE_PREVIEW_PORT`（`WEB_PORT` に 5790 を足した番号。既定は 8790）です。`WEB_PORT` を変えれば、一緒に変わります。使われている番号のときは、黙ってずれずに止まります（`strictPort`）
- `WEB_ORIGIN`（画面の URL）は、画面とサーバが別の Worker なので入れます。公開のときに、`pnpm deploy:cf` が `apps/api/.env.deploy` に書き足します
- `apps/api/cloudflare.config.ts` から、サーバの本体（`apps/api/src`）も読むファイル（`src/limits.ts` など）を import しません。`@cloudflare/vite-plugin` は、設定ファイルが読むファイルを、開発サーバから隠す（`server.fs.deny`）ので、`pnpm dev` のサーバが `Failed to load url /src/limits.ts ... Does the file exist?` で起きません（`./src/limits` と拡張子なしで書くと、migration を当てる段で `Cannot find module` になります）。設定ファイルに要る数（回数の制限の数など）は、設定ファイルに直に書き、`limits.ts` の定数と同じかを、テストで見ます（下の「ログインなしで開ける道に、回数の制限を付ける」）
- テストから設定を呼ぶとき（`import config from '../cloudflare.config'` して `config({ ... })`）は、引数に `mode` と `isPreview` の両方が要ります（`config({ mode: 'production', isPreview: false })`）。`isPreview` を渡さないと、`pnpm typecheck` が `Property 'isPreview' is missing` で落ちます（`vitest` は型を見ないので、テストは通ります）

### コマンド

| コマンド                                          | すること                                                                                 |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `pnpm --filter @app/web build:local`              | サーバが `localhost`（`API_PORT`）の前提で画面をビルドする。公開はしない、手元の確かめ用 |
| `pnpm deploy:cf`                                  | DB の用意と migration、サーバ、画面を、Cloudflare に公開する                             |
| `pnpm --filter @app/api exec cf deploy --dry-run` | サーバの公開の空実行。Cloudflare のアカウントには触らない                                |

### 定期実行（cron）を足す

決まった時刻に Worker を動かすには、設定と、Worker の `scheduled` の 2 つを足します。

1. `apps/api/cloudflare.config.ts` の `import` に `triggers` を足し（`import { bindings, defineConfig, triggers } from 'cf/config'`）、`worker` に `triggers: [triggers.scheduled({ schedule: '*/5 * * * *' })]` を書きます（5 分おきの例。cron の書き方は [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/) にあります）
2. `apps/api/src/worker.ts` の `export default` に `scheduled` を足します。Hono のアプリは通らないので、DB は `fetch` と同じ作り方で、`env` から作ります（書き方は、下の「定期実行（cron）の中で DB を使う」にあります）。model などの部品（ルートが `c.var.di` で受け取るもの）を使うときは、`openScope({ ...env, db })`（`apps/api/src/container.ts`）で、自分でスコープを開き、終わったら `await scope.dispose()` で閉じます

手元で 1 回動かすには、`pnpm dev` を動かしたまま、サーバ（`API_PORT`。既定は 8787）の Local Explorer に POST します。`worker` は Worker の名前（`apps/api/cloudflare.config.ts` の `name`）、`cron` は必須、`scheduled_time`（エポックのミリ秒）は省略できます。`scheduled` の中の `console.log` は、`pnpm dev` の画面に出ます。

```bash
curl -X POST 'http://localhost:8787/cdn-cgi/local/explorer/api/local/scheduled?worker=my-app-api' \
  -H 'content-type: application/json' -d '{"cron":"*/5 * * * *"}'
```

公開は、今までどおり `pnpm deploy:cf` です（公開のときに、`cf deploy` が cron も登録します。公開した Worker での動きは、確かめていません）。

### ログインなしで開ける道に、回数の制限を付ける

ログインなしで開ける道（`apps/api/tests/routes.test.ts` の `PUBLIC_ROUTES` に足す道）は、連打されると、DB の読み取りなどを使います。Cloudflare の回数の制限（Rate Limiting の binding）で、同じ IP から開ける回数を決めるには、次の順に足します。

1. `apps/api/cloudflare.config.ts` の `worker.env` に、`PUBLIC_LIMITER: bindings.rateLimit({ namespace: '2001', simple: { limit: 30, period: 60 } })` を足します。`period` は 10 か 60（秒）のどちらかだけです。`namespace` は、正の整数を文字列で書き、同じ Cloudflare のアカウントのほかの Worker と重ならない値にします（同じ値の binding は、Worker が違っても、同じ IP の数えを共有します）
2. `apps/api/src/limits.ts` に、同じ数を `PUBLIC_RATE_LIMIT`（30）と `PUBLIC_RATE_PERIOD_SECONDS`（60）の定数で置きます。設定ファイルは `limits.ts` を読めないので（上の「手元で動かすとき」）、数は 2 か所に書き、同じかを手順 5 のテストで見ます
3. `apps/api/src/bindings.ts` の `Bindings` に、`PUBLIC_LIMITER?: { limit: (options: { key: string }) => Promise<{ success: boolean }> }` の型を足します。Cloudflare だけの型を `apps/api/src` に持ち込まないよう、型は手で書きます。`?` は、binding の無い環境（手元のテストなど）のためです。Worker の入口（`apps/api/src/worker.ts`）は、`env` を丸ごとサーバに渡し、IP の入るヘッダーの名前も `CLIENT_IP_HEADER`（`cf-connecting-ip`）で渡しているので、入口で足すものはありません
4. 呼び出しの入口で、`c.env.CLIENT_IP_HEADER` の名前のヘッダーから IP を読み、`c.env.PUBLIC_LIMITER.limit({ key: <IP> })` の `success` を見ます。IP が分からないとき・binding が無いときは、止めません。超えたら、`Retry-After`（`PUBLIC_RATE_PERIOD_SECONDS`）を付けて 429 を返します。**429 は、ルートが 1 つか 2 つなら、ルートのハンドラから返すのが素直です。** ミドルウェアが返した 429 は、Hono RPC の応答の型に入らないので、フックで `res.status === 429` と比べると、型が落ちます（ハンドラから返すと、型に 429 が入ります。429 のときに `rpcError` が出す文は、`rpc.tooMany`（「呼び出しが多すぎます」）です）。**ログインなしの道が複数あって、全部に同じ制限を付けるときは、門番（ミドルウェア）で返してかまいません。** そのときフックは、`const status: number = res.status` で数として受けてから、`status === 429` と比べます（型に入っていない値を、そのまま比べると、型が落ちるためです）
5. テストでは、binding の代わりに、数えるだけの偽物を `env` に渡して、制限の数を超えた回が 429 と `Retry-After` になること、別の IP は通ることを見ます。設定の数は、`config({ mode: 'production', isPreview: false }).worker.env.PUBLIC_LIMITER.simple` が `{ limit: PUBLIC_RATE_LIMIT, period: PUBLIC_RATE_PERIOD_SECONDS }` と等しいかで見ます（`isPreview` が要る理由は、上の「手元で動かすとき」）

手元の `pnpm dev` でも効きます（上の数なら、30 回を超えた 31 回目から、429 と `Retry-After: 60` になります）。Cloudflare の文書によると、数えるのは Cloudflare の場所（データセンター）ごとで、全世界の合計ではなく、近似です（上限を少し超えて通ることがあります）。止められた呼び出しは、数に足されません。公開した Cloudflare では、確かめていません。

**束縛は、用途で分けます（1 つの束縛に、何でも掛けません）。** 回数の制限は、鍵（IP や利用者の id）ごとの回数だけを数え、中身は見ません。重い操作（外へ取りに行く・AI を呼ぶなど）のために決めた少ない数（例: 1 分に 6 回）の束縛を、ふつうの書き込みにまで掛けると、メモを数件足しただけで止まります。次の 3 つに分けて、別々の束縛（`namespace` も別の値）にします。

- 重い操作: 少ない数（例: 1 分に 6 回）。鍵は、ログインした人の id
- ログインした本人の、ふつうの書き込み: 1 分に 60 回。鍵は、ログインした人の id
- ログインなしの道: 利用者の IP ごと（上の手順。例: 1 分に 30 回）。鍵は、`ip:<アドレス>` のように、人の id と重ならない形にします

読むだけの道は、書き込みの束縛には掛けず、ゆるい数（例: 1 分に 120 回）の別の束縛にするか、掛けません。ログインなしで開ける、読むだけの道（紹介のページが読み込む道など）も、ログインなしの道の少ない数には掛けず、この読むだけの束縛にします（同じ束縛にすると、ページを続けて読み込むだけで、書き込みや送信の数を食います）。**足す数は、ふつうに使って、届かない数にします**（手元の `pnpm dev` で、足す・消すを続けて 20 回ほど押して、429 が出ないことを見ます）。この見本には、束縛は 1 つも入っていません（見本のメモの書き込みは、数えられません）。

## Cloudflare に公開する

Cloudflare の操作は、公式の [`cf` コマンド](https://developers.cloudflare.com/cf/)でします（依存に入っているので、入れ直す必要はありません）。画面とサーバは、別々の Worker として公開します。Worker の名前は、それぞれの `cloudflare.config.ts` の `name` で、サーバは `my-app-api`、画面は `my-app-web` です。

### 手元から公開する

[cloudflare-postgres] 先に、`apps/api/.env.deploy` の `DATABASE_URL=` に、公開先の PostgreSQL の接続文字列を書きます（下の「Cloudflare の DB（PostgreSQL）」の節の「Cloudflare で使う」）。

1. `pnpm --filter @app/api exec cf auth login` で Cloudflare にログインします
2. `pnpm deploy:cf` を流します

`apps/api/.env.deploy` は、公開用の秘密の値を書くファイルです。このフォルダを作るときに自動で入り（`BETTER_AUTH_SECRET` に、公開用のでたらめな値が入っています）、`.env.*` なので git には入りません。

`pnpm deploy:cf` は、次のことを順にします。

1. DB を用意して、migration を当てます（名前が同じものがあればそれを使い、無ければ作ります）
2. サーバを公開します
3. 画面を、サーバの URL を埋め込んで公開します
4. はじめの 1 回だけ、公開先の URL（`WEB_ORIGIN` など。下の「気をつけること」）を `apps/api/.env.deploy` に書き足して、サーバをもう一度公開します。ここまで済むと、ログインできるようになります
5. 画面の URL を 1 行で出します

[cloudflare-sqlite] 手順 1 の DB は、D1 です（下の「Cloudflare の DB（D1）」の節の「Cloudflare で使う」）。
[cloudflare-postgres] 手順 1 の DB は、PostgreSQL で、Hyperdrive を通します（下の「Cloudflare の DB（PostgreSQL）」の節の「Cloudflare で使う」）。

2 回目からは、同じ `pnpm deploy:cf` だけで、コードと表の変更（migration）が入れ替わります。

気をつけること:

- 公開用の `BETTER_AUTH_SECRET` は、手元の `.dev.vars` とは別の値です。別の PC でこのリポジトリを取ってきたときは、新しく作らず、元の PC の `apps/api/.env.deploy` を写してください（値が変わると、ログインしている人が全員外れます）。ファイルが無いまま `pnpm deploy:cf` を流すと、書き方を言って止まります
- 独自のドメインにするときは、`apps/api/.env.deploy` の `BETTER_AUTH_URL`（サーバ）と `WEB_ORIGIN`（画面）を、その URL に書き換えて、`pnpm deploy:cf` をもう一度流します
- Google や GitHub でログインするなら、`GOOGLE_CLIENT_ID` と `GOOGLE_CLIENT_SECRET`、`GITHUB_CLIENT_ID` と `GITHUB_CLIENT_SECRET` も `apps/api/.env.deploy` に書いて、`pnpm deploy:cf` を流します
- ログインの試行の回数の制限は、公開した Worker で効きます。Worker の入口（`apps/api/src/worker.ts`）が、利用者の IP の入るヘッダー（`cf-connecting-ip`）の名前をサーバに渡し、`apps/api/src/auth.ts` が、`BETTER_AUTH_URL` が `localhost` でないときに有効にします。数えは DB の `rate_limit` の表に持つので、Cloudflare が要求を何台もの機械に振り分けても、同じ数を見ます。手元の `cf dev` では効きません
- パスワードの計算（scrypt）は、手元の `cf dev` で、アカウント作成もログインも 65 ミリ秒ほどかかります（Node.js と同じです）。Cloudflare の無料プランは、1 回の要求の CPU 時間の上限が短い（10 ミリ秒）ので、超えて落ちるおそれがあります。Cloudflare の文書（[Workers の上限](https://developers.cloudflare.com/workers/platform/limits/)）では、上限をたまに超える分は見逃され、続けて超えると Error 1102（`Worker exceeded resource limits`）で止まります。ログインが落ちるようになったら、有料プランにします
- 手元の `cf dev` では、`curl` など Origin の無い POST は、Vite を通るときに `Sec-Fetch-Mode` が付くので、403（`MISSING_OR_NULL_ORIGIN`）になります。ブラウザは影響を受けません
- 秘密の値を変えたときも、`apps/api/.env.deploy` を直して `pnpm deploy:cf` を流します。サーバだけを入れ替えるなら `pnpm --filter @app/api run deploy --secrets-file .env.deploy` です。`--secrets-file` を付けない `pnpm --filter @app/api run deploy` は、秘密の値はそのままで、DB の用意と migration、コードの入れ替えだけをします
- 画面だけを入れ替えるなら `VITE_API_URL=<サーバの URL> pnpm --filter @app/web run deploy` です。`VITE_API_URL` が無いと、`localhost` を向いたまま公開してしまわないように、ビルドが止まります
- 公開の前に形だけ確かめるなら `pnpm --filter @app/api exec cf deploy --dry-run`（ログインは要りません）。空実行は、ログインの情報を読まず、Cloudflare の API を呼ばず、DB などの資源も作りません。外に出るのは、下の匿名の使用状況と、1 日に 1 回までの `cf` の新しい版の問い合わせ（npm。CI では動きません）だけです
- `cf` は匿名の使用状況を送ります。止めるときは、環境変数 `CF_SEND_TELEMETRY=false`（か `DO_NOT_TRACK=1`）を付けます

### GitHub Actions で、main に入るたびに公開する

`.github/workflows/deploy.yml` が、`main` に入ったときと、Actions の「Deploy to Cloudflare」の **Run workflow** を押したときに、CI（`.github/workflows/ci.yml`）を流し、通ったときだけ `pnpm deploy:cf` を流します。開発中の push や pull request では、何も流れません（GitHub Actions の無料の枠を使わないため）。値が登録されていないあいだは、CI だけを流して、公開のジョブを飛ばします（`ready` のジョブ。飛ばしたことは、その実行の要約に出ます）。

リポジトリの **Settings** → **Secrets and variables** → **Actions** に、次を登録します。

- [cloudflare-sqlite] **Secrets** の `CLOUDFLARE_API_TOKEN` と `CLOUDFLARE_ACCOUNT_ID`: Cloudflare で、Workers Scripts の Edit と D1 の Edit の権限を付けた API トークンと、アカウント ID。この 2 つが登録されるまで、公開は飛ばされます
- [cloudflare-postgres] **Secrets** の `CLOUDFLARE_API_TOKEN` と `CLOUDFLARE_ACCOUNT_ID`: Cloudflare で、Workers Scripts の Edit と Hyperdrive の Edit の権限を付けた API トークンと、アカウント ID。この 2 つが登録されるまで、公開は飛ばされます
- **Secrets** の `BETTER_AUTH_SECRET`: ログインの情報を守る秘密の値。手元の `apps/api/.env.deploy` にある値を、そのまま登録します（別の値にすると、ログインしている人が全員外れます）
- [cloudflare-postgres] **Secrets** の `DATABASE_URL`: 公開先の PostgreSQL の接続文字列
- **Variables** の `BETTER_AUTH_URL` と `WEB_ORIGIN`（独自のドメインにするときだけ）: サーバと画面の URL。`workers.dev` のままなら、登録しなくてかまいません（`pnpm deploy:cf` が、公開した Worker の URL から決めて、`apps/api/.env.deploy` に書き足します）

はじめの公開は、手元から `pnpm deploy:cf` を流すか、Actions の **Run workflow** を押します。**GitHub Actions で実際に流したことは、まだありません。** 本物の Cloudflare への公開も、確かめていません（GitHub Actions の `ready` の判定・`needs`・秘密の値の渡し方を含みます）。

### GitHub につないで、push のたびに自動で公開する

Cloudflare の [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) に GitHub のリポジトリをつなぐと、push のたびにビルドと公開が自動で走ります。画面とサーバは別々の Worker なので、同じリポジトリを 2 回つなぎます（[モノレポのつなぎ方](https://developers.cloudflare.com/workers/ci-cd/builds/advanced-setups/#monorepos)）。先に、上の「手元から公開する」を 1 回済ませておきます（秘密の値・DB・URL は、そのまま使われます）。

1. Cloudflare のダッシュボードで、それぞれの Worker の **Settings** → **Builds** → **Connect** から、このリポジトリをつなぎます
2. 次の設定を入れます

   | 設定           | サーバ            | 画面            |
   | -------------- | ----------------- | --------------- |
   | Root directory | `apps/api`        | `apps/web`      |
   | Build command  | 空のまま          | 空のまま        |
   | Deploy command | `pnpm run deploy` | `npx cf deploy` |

3. サーバのビルドが使う API トークンに、DB を触る権限を足します（下の「気をつけること」）

気をつけること:

- Worker の名前は、その Root directory の `cloudflare.config.ts` の `name` と同じにします
- サーバの Deploy command の `pnpm run deploy` は、手元の `pnpm deploy:cf` のサーバの部分と同じです。DB の用意と migration を済ませてからサーバを公開するので、push のたびに、新しい migration も当たります。`--secrets-file` を付けないので、秘密の値は手元から公開したときのものが残ります
- [cloudflare-sqlite] D1 を作ったり、migration を当てたりするので、サーバのビルドが使う API トークンに権限が要ります。Cloudflare が自動で作るトークンには、Workers Scripts・KV・R2 などの編集の権限だけで、D1 は入っていません（公式の [Workers Builds の設定](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/#api-token)）。**Settings** → **Builds** の **API token** で、**My Profile** → **API Tokens** から、**D1 Edit** を足したトークンを作って選びます
- [cloudflare-postgres] Hyperdrive を作ったり、migration を当てたりするので、サーバのビルドが使う API トークンに権限が要ります。Cloudflare が自動で作るトークンには、Workers Scripts・KV・R2 などの編集の権限だけで、Hyperdrive は入っていません（公式の [Workers Builds の設定](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/#api-token)）。**Settings** → **Builds** の **API token** で、**My Profile** → **API Tokens** から、**Hyperdrive Edit** を足したトークンを作って選びます
- アカウントが 1 つに決まらないと、`cf` は止まります（[Use cf in CI](https://developers.cloudflare.com/cf/ci/#provide-credentials)）。止まったら、**Build variables and secrets** に `CLOUDFLARE_ACCOUNT_ID` を入れます
- [cloudflare-postgres] サーバの `DATABASE_URL`（公開先の接続文字列）は、ビルドのときだけ使う値です。サーバの **Build variables and secrets** に、秘密として入れます。Worker には入りません
- **この節の Workers Builds の設定は、Workers Builds では動かしていないので、確かめていません**（API トークンの権限・`CLOUDFLARE_ACCOUNT_ID`・ビルドの環境で `pnpm run deploy` が動くこと）。公式の文書に合わせて書いています
- 画面の `VITE_API_URL`（サーバの URL）は、ビルドのときに画面へ埋め込まれる値です。実行時の変数ではないので、画面の **Settings** → **Builds** の **Build variables and secrets** に入れます。無いと、画面のビルドは止まります
- GitHub Actions から公開するやり方は、[Use cf in CI](https://developers.cloudflare.com/cf/ci/) にあります
