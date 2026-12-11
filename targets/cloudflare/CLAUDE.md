## Cloudflare

- **サーバの入口は `apps/api/src/worker.ts`（Cloudflare Workers）。** Cloudflare だけの型や API は `worker.ts` 以外に書かない。
- **Cloudflare の部品（`hono/cloudflare-workers`）は使わない。** Hono 5 で `hono` の外に出たため、`hono/cloudflare-workers` は無い。要るときは `@hono/cloudflare-workers`。
- **画面は `VITE_API_URL` でサーバの URL を上書きする。** 本番のビルドで `VITE_API_URL` が無いと、`localhost` を向いたまま公開しないように `apps/web/vite.config.ts` がビルドを止める（環境変数 `LOCAL_BUILD` があるときは止めない）。手元のビルドの確認は `pnpm --filter @app/web build:local`（`LOCAL_BUILD=1 cf build`。`VITE_API_URL` が無いので、`DEFAULT_API_URL`（`API_PORT` の `localhost`）を向く。`cf build` は `--mode` を受け付けないので、モードではなく環境変数で分けている）。
- **手元の秘密は `apps/api/.dev.vars`、Cloudflare へは `apps/api/.env.deploy`。** `pnpm deploy:cf` が `--secrets-file` で渡す。README の「Cloudflare に公開する」。`.dev.vars` は、無ければ `pnpm dev` が作る（`apps/api/package.json` の `dev:env`）。`.env.deploy` は作らない（公開の値なので、元の PC のものを写す）。
- **`deploy.cf.mjs` が `apps/api/.env.deploy` に書き足す値は、`process.env` にも入れる。** GitHub Actions は、登録していない Variables を、空の環境変数にして渡す。`cf deploy --secrets-file` は、ファイルにある名前の値を、同じ名前の環境変数（空でも）で上書きするので、入れないと、書き足した `BETTER_AUTH_URL` と `WEB_ORIGIN` が空で上がる。公開の手順に、ファイルへ書き足す値を足すときも、同じにする。
- **Cloudflare の操作は `cf` コマンドでする。** 設定は各アプリの `cloudflare.config.ts`。公開は `pnpm deploy:cf`（DB の用意と migration も一緒に流れる）。アカウントに触るコマンド（`cf auth login`、`pnpm deploy:cf`、空実行でない `cf deploy` など）は、人に頼まれたときだけ流す。
- **`main` に入ったときの公開は、`.github/workflows/deploy.yml` が流す。** CI（`ci.yml`。`deploy.yml` に呼ばれる形で、自分では回らない）が通ったときだけ `pnpm deploy:cf` を流し、`CLOUDFLARE_API_TOKEN` と `CLOUDFLARE_ACCOUNT_ID` が登録されていないあいだは、公開のジョブを飛ばす（`ready`）。ワークフローに `pull_request` や、`main` 以外への push を足さない（GitHub Actions の無料の枠を、開発中に使わないため）。
- **回数の制限の束縛は、用途で分ける。** 重い操作（少ない数）・ログインした本人のふつうの書き込み（1 分に 60 回。鍵は利用者の id）・ログインなしの道（IP ごと。鍵は `ip:<アドレス>`）を、別々の束縛（`namespace` も別の値）にする。1 つの束縛に何でも掛けると、重い操作のための少ない数が、ふつうの書き込みに当たって、数件で止まる。読むだけの道（ログインなしで開ける、ページが読み込む道を含む）は、書き込みや送信の束縛には掛けず、ゆるい数（例: 1 分に 120 回）の別の束縛にするか、掛けない。足す数は、ふつうに使って届かない数にする（足す・消すを続けて 20 回ほど押して、429 が出ないことを見る）。この見本には、束縛は入っていない。手順は README の「ログインなしで開ける道に、回数の制限を付ける」。

### Cloudflare で確かめる

```bash
pnpm --filter @app/api exec cf deploy --dry-run   # サーバの公開の空実行（Cloudflare のアカウントには触らない）
```

`pnpm check:routes` は `VITE_API_URL` が要りません。
