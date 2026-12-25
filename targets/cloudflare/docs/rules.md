## Cloudflare

- **サーバの入口は `apps/api/src/worker.ts`（Cloudflare Workers）。** Cloudflare だけの型や API は `worker.ts` 以外に書かない。`hono/cloudflare-workers` は Hono 5 で無くなったので、要るときは `@hono/cloudflare-workers`。
- **画面は `VITE_API_URL` でサーバの URL を上書きする**（本番のビルドで無いと `apps/web/vite.config.ts` が止める。環境変数 `LOCAL_BUILD` があれば止めない）。手元のビルドの確認は `pnpm --filter @app/web build:local`（`cf build` は `--mode` を受け付けないので、環境変数で分けている）。
- **手元の秘密は `apps/api/.dev.vars`（無ければ `pnpm dev` が作る）、Cloudflare へは `apps/api/.env.deploy`（`pnpm deploy:cf` が `--secrets-file` で渡す）。** `.env.deploy` は作らず、元の PC のものを写す（README の「Cloudflare に公開する」）。
- **`deploy.cf.mjs` が `apps/api/.env.deploy` に書き足す値は、`process.env` にも入れる**（GitHub Actions は、登録していない Variables を空の環境変数で渡し、`cf deploy --secrets-file` は、ファイルの値をそれで上書きするので、入れないと `BETTER_AUTH_URL` と `WEB_ORIGIN` が空で上がる）。
- **Cloudflare の操作は `cf` コマンドで、設定は各アプリの `cloudflare.config.ts`。** アカウントに触るコマンド（`cf auth login`、`pnpm deploy:cf`、空実行でない `cf deploy` など）は、人に頼まれたときだけ流す。
- **`main` に入ったときの公開は `.github/workflows/deploy.yml`**（呼ぶ CI〔`ci.yml`〕が通ったときだけ `pnpm deploy:cf` を流し、`CLOUDFLARE_API_TOKEN` と `CLOUDFLARE_ACCOUNT_ID` が無いあいだは飛ばす）。ワークフローに `pull_request` や、`main` 以外への push を足さない（GitHub Actions の無料の枠を、開発中に使わないため）。
- **回数の制限の束縛は、用途で分ける**（この見本には入っていない）。重い操作（少ない数）・ログインした本人のふつうの書き込み（1 分に 60 回。鍵は利用者の id）・ログインなしの道（IP ごと。鍵は `ip:<アドレス>`）は、別々の束縛（`namespace` も別）にする（まとめると、ふつうの書き込みが、重い操作の少ない数で止まる）。読むだけの道（ログインなしで開ける、ページが読み込む道を含む）は、書き込みや送信の束縛に掛けず、ゆるい数（例: 1 分に 120 回）の別の束縛にするか、掛けない。数は、足す・消すを 20 回ほど続けても 429 が出ない数にする。
- **ミドルウェアが返した 429 は Hono RPC の型に入らないので、フックは `const status: number = res.status` で受けてから比べる。** `namespace` が同じ束縛は、別の Worker とも数えを共有する（同じアカウントのほかの Worker と重ならない値にする）。`period` は 10 か 60（秒）だけ。

### Cloudflare で確かめる

```bash
pnpm --filter @app/api exec cf deploy --dry-run   # サーバの公開の空実行（Cloudflare のアカウントには触らない）
```

`pnpm check:routes` は `VITE_API_URL` が要りません。
