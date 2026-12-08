### Node.js のサーバで公開する

Node.js が動く場所なら、どこでも動かせます（自分のサーバ、Google Cloud Run、Fly.io、Render、AWS の ECS など）。`Dockerfile` が入っているので、Docker のイメージにして持っていけます。

公開と同じ形を、手元で試す（日々の開発は `pnpm dev` です）:

```bash
pnpm build:node
pnpm start
```

http://localhost:3000 で、画面も API も同じ場所から返ります（番号は、環境変数 `PORT`、なければ `apps/api/src/limits.ts` の `WEB_PORT` です）。手元用の値は、リポジトリの一番上の `.env` にあります（作るときに自動で入り、git には入りません。`pnpm dev` も同じ `.env` を読みます）。`pnpm dev` も同じ `WEB_PORT` の番号を使うので、同時には動かせません（`PORT=3001 pnpm start` のように、番号を変えられます）。

Docker のイメージを作る:

```bash
docker build -t my-app .
```

- 先に `pnpm install` を済ませて、`pnpm-lock.yaml` と `pnpm-workspace.yaml` をコミットしておきます（イメージの中で、lockfile どおりに依存を入れます）
- `.env` はイメージに入りません。値は、動かすときに渡します（`docker run --env-file` か、公開先の環境変数の設定）
- 公開するときは、`BETTER_AUTH_URL` を公開した URL に、`BETTER_AUTH_SECRET` を新しく作った値にします
- 外に出すときは、手前にリバースプロキシ（`X-Forwarded-For` を付けるもの）を置きます。直接出すと、ログインの試行の回数の制限が、利用者ごとではなく全員で 1 つになります（サーバが、相手の IP を見分けられないためです）。`X-Forwarded-For` の値が複数（中継が 2 つ以上）のときも、better-auth は信頼せず、全員で 1 つになります。そのときは、いちばん手前の中継が利用者の IP を 1 つだけ入れるヘッダーの名前を、環境変数 `CLIENT_IP_HEADER` に入れます（そのヘッダーで数え、`NODE_ENV` によらず、公開したサーバでは回数の制限が効きます）
- 回数の制限（better-auth の既定）は、`NODE_ENV` が `production` のときだけ効きます。Docker のイメージには入っているので効きます。`pnpm start` は入っていないので、効きません
