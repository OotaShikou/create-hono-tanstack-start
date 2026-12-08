### AWS に公開する

AWS では、画面と API をまとめたサーバ（Lambda 1 つ。Function URL で公開）の前に CloudFront を置き、DB は RDS の PostgreSQL にします。作るのは [AWS CDK](https://docs.aws.amazon.com/cdk/) で、定義は `apps/server/cdk.ts` です。公開は 1 コマンドで、手元で試すもの（`pnpm deploy:aws:local`）と、本番（`pnpm deploy:aws`）があります。

作るもの: VPC（公開のサブネットだけ。NAT は作りません）・RDS の PostgreSQL 18（`db.t4g.micro`・20GB）・Secrets Manager の秘密（DB のパスワード）・Lambda・CloudFront。DB は一緒にできるので、別に用意する必要はありません。

**手元で試す（Floci）**: 日々の開発は `pnpm dev` で、Floci は、AWS に公開した形を手元で確かめるときに使います。[Floci](https://floci.io/floci/) は、AWS の代わりを手元で動かす道具です（無料で、登録は要りません）。本番と同じ定義を、そのまま手元に公開できます。用意するものは、Docker（Docker Desktop など）だけです。

1. `pnpm deploy:aws:local` を流します。Floci を起こし、画面とサーバのビルド → 公開、の順に進みます
2. 終わりに `公開できました: http://….lambda-url.us-east-1.localhost:4566` と出ます。この URL をブラウザで開き、ログインの画面の「はじめての方は、アカウントを作る」から、メールアドレスとパスワードでアカウントを作って入ります（押す順は、上の「手元で動かす」と同じです）

手元で試すときに知っておくこと:

- 初回は、Floci と、Lambda・PostgreSQL の Docker イメージ（合わせて 1.1GB ほど）を取るので、回線によって数分かかります。2 回目からは 30 秒ほど（変えたところが無ければ 10 秒ほど）で終わります。Floci の版は `compose.aws.yaml` で 2.6.0 に決めてあります。Lambda の実行環境は `apps/server/cdk.ts` の `runtime`（`nodejs26.x`）で、Floci 2.6.0 がこの実行環境を動かせるかは、確かめていません
- Floci で試すときの秘密の値は、リポジトリの一番上の `.env.aws.local` に入ります（無ければ作ります。git には入りません。`pnpm dev` が読む `.env` とは別のファイルです）
- **手元では CloudFront を通りません。** Floci 2.6.0 の CloudFront は、Lambda の Function URL を origin にできないためです（CloudFront は作るだけ作ります）。出る URL は Lambda の URL で、CloudFront のキャッシュと `/assets/*` の出し分けは、手元では確かめられません
- ブラウザは、`*.localhost` を自分の PC として開くもの（Chrome など）を使います
- 公開したものと DB の中身は、Floci を止めても残ります（Docker のボリュームに入ります）
- Floci は 4566 番と 7001〜7099 番を使うので、ほかのプロジェクトの Floci や LocalStack と同時には起こせません。どちらも、この PC の中（`127.0.0.1`）からだけ届くようにしてあります（Floci は Docker を操作できるので、同じネットワークのほかの機器には開けません）
- DB への接続は、手元でも TLS（証明書の検証つき）です。証明書は、Floci のものを Lambda に添えて渡します。本物の RDS の証明書（Amazon のもの）での接続は、手元では確かめられません
- 動かないときは、`docker compose -f compose.aws.yaml logs floci` を見ます。Lambda と DB の出力も、ここに出ます
- 手元で確かめられるのは、定義が通ることと、動くことまでです。権限・料金・本物の CloudFront は、本物の AWS で確かめます

手元の片付け:

- Floci を止める（公開したものと DB の中身は残ります）: `docker compose -f compose.aws.yaml down`
- 公開したものを消す: `pnpm destroy:aws:local`（Lambda と DB の入れ物のコンテナは、Floci が消します）
- Floci ごとまっさらにする: `pnpm destroy:aws:local` のあと、`docker rm -f floci-aws-ecr-registry`（Floci が起こす補助のコンテナです）、`docker compose -f compose.aws.yaml down -v` の順に流します。Floci が作った Docker のボリューム（`floci-aws-` で始まる名前。DB の入れ物と、補助のコンテナの分）は残るので、`docker volume ls` で見て、要らなければ `docker volume rm <名前>` で消します

**本番に公開する**: 用意するものは、AWS のアカウントと、手元の認証情報（`aws configure` か、環境変数 `AWS_PROFILE` と `AWS_REGION`）です。

1. リポジトリの一番上の `.env.aws` に、`BETTER_AUTH_SECRET` があることを確かめます（作るときに自動で入っていて、git には入りません）。Google や GitHub でログインするなら、`GOOGLE_CLIENT_ID` と `GOOGLE_CLIENT_SECRET`、`GITHUB_CLIENT_ID` と `GITHUB_CLIENT_SECRET` も足します
2. `pnpm deploy:aws` を流します。画面とサーバのビルド → `cdk bootstrap`（はじめの 1 回だけ実際に作り、あとは変更なしで終わります） → 公開、の順に進みます
3. はじめの公開では、CloudFront の URL が公開してはじめて分かるので、`.env.aws` の `BETTER_AUTH_URL` に自動で書き足して、もう一度公開します。終わりに `公開できました: https://….cloudfront.net` と出ます。ここまで済むと、ログインできるようになります
4. Google や GitHub でログインするなら、それぞれの callback URL を `<その URL>/api/auth/callback/google`・`<その URL>/api/auth/callback/github` にします

本番で知っておくこと:

- **費用がかかります。** RDS は、動かしているあいだずっと料金がかかります（インスタンスと保存領域の分）。Secrets Manager の秘密にも、月ごとの料金がかかります。Lambda と CloudFront は、使った分です。金額は AWS の料金のページで確かめてください。使わないときは、片付けます
- 片付け: `pnpm --filter @app/server run build:aws` のあとに、`pnpm --filter @app/server exec cdk destroy` を流します（確認が出ます）。DB は、最後のスナップショットが残ります（消すまで保存の料金がかかります）。要らなければ、AWS のコンソールで消します
- 公開せずに形だけ見るなら、`pnpm --filter @app/server run build:aws` のあとに `pnpm --filter @app/server exec cdk synth`（認証情報は要りません）
- `.env.aws` の値は Lambda の環境変数になります。CloudFormation のテンプレート（`apps/server/cdk.out/`）にもそのまま入るので、`cdk.out/` は git に入れません。DB のパスワードは、環境変数にもテンプレートにも入りません
- Lambda に渡すのは、`apps/server/cdk.ts` の `ENVIRONMENT_NAMES` にある名前のうち、値のあるものだけです。`NODE_ENV` は渡していないので、better-auth のログインの試行の回数の制限（`NODE_ENV` が `production` のときだけ効きます）は、このままでは効きません。`apps/server/cdk.ts` の `environment` に `NODE_ENV: 'production'` を足すと効きます。効かせても、CloudFront と Function URL を通った `X-Forwarded-For` が複数の値になると、better-auth は信頼せず、数えが利用者ごとにならず全員で 1 つになります。本物の AWS では、どちらも確かめていません
- Function URL は、CloudFront を通さずに直接呼ばれても応えます
- ログは CloudWatch Logs に入り、消さないかぎり残ります
- 自分のドメインで出すときは、`apps/server/cdk.ts` の CloudFront に、ドメイン名と証明書を足し、`.env.aws` の `BETTER_AUTH_URL` をそのドメインにします

**AWS での DB**: RDS の PostgreSQL です（`apps/server/cdk.ts` で、サーバと一緒に作ります）。接続の情報（ホスト・利用者・パスワード）は Secrets Manager に入り、Lambda が起動のときに読みます。Lambda に渡すのは、秘密の場所（`DATABASE_SECRET_ARN`）だけなので、`.env.aws` に DB の接続文字列は要りません。

- migration は、Lambda が起動のときに当てます（`apps/api/migrations/` をサーバと一緒に束ねます）。何台かが同時に起きても、PostgreSQL のロック（advisory lock）で 1 台ずつ当てるので、壊れません
- 表を変えたら、`pnpm db:generate` → 中身を読んでコミット → `pnpm deploy:aws` の順です。新しい Lambda が最初に動くときに当たります。そのとき古い Lambda がまだ動いていることがあるので、列を消す・名前を変える変更は、2 回に分けて公開します
- Lambda は、動いている入れ物 1 つにつき、DB への接続を 2 本まで持ちます（1 本は、migration の排他に使います）。DB の接続の上限は、インスタンスの大きさで決まります。同時に動く Lambda の数 × 2 が、上限を超えないようにします
- DB への接続は TLS で、証明書を検証します。Node.js 20 以降の Lambda は、環境変数 `NODE_EXTRA_CA_CERTS=/var/runtime/ca-cert.pem` を入れないと、RDS の証明書（Amazon のもの）を読まないので、`apps/server/cdk.ts` で入れています

**DB の置き方（RDS）**: DB は、インターネットから届く置き方にしています（公開のサブネットに置き、`PubliclyAccessible` で、5432 番を全体に開けています）。Lambda を VPC に入れると、Google や GitHub でのログインのような外向きの通信に NAT（動かしているあいだずっと料金がかかる）が要るので、それを作らずに済ませるための選び方です。

- 守りは、DB への接続を TLS に限り、Lambda が証明書を検証することと、パスワードが CDK の作る 30 文字のでたらめな値で、Secrets Manager にしか無いことです。ただ、ポートが開いているので、閉じた置き方よりは、パスワードの総当たりに向き合います
- 公開のとき `cdk` が、`SecurityGroupIngress`（5432 番を `0.0.0.0/0` に開けている）と `PubliclyAccessible` の警告を出します。この置き方のためで、正しい動きです
- 閉じた置き方にするときは、`apps/server/cdk.ts` で、DB を `PRIVATE_ISOLATED` のサブネットに置き、`publiclyAccessible` と 5432 番の許可を外し、Lambda を同じ VPC に入れます。そのうえで、Lambda から外（Secrets Manager・Google・GitHub）へ出る道（NAT か、VPC エンドポイント）が要ります
