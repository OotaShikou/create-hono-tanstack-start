## AWS

- **場所**: 「何をするか」は `apps/api`、「どこで動かすか」は `apps/server/src/<場所>/`、「どうつなぐか」は `infra/`（Terraform）に書く。`apps/server/src/<場所>/` の 1 ファイルが、AWS に置く 1 つの単位の入口になり、フォルダの名前（いまは `lambda/`）が、動かす場所を表す。手元の設定は `compose.aws.yaml`、通し検証は `e2e/aws/`。見本は、メモを作ると裏で S3 に控えを置く仕事（`apps/api/src/jobs/`・`infra/jobs.tf`・`infra/notes.tf`・`e2e/aws/notes-archive.spec.ts`）と、EC2 の見本（`infra/ec2.tf`）。

  ```text
  apps/api/src/
    jobs/index.ts     裏で動かす仕事（Hono のルート）と、届いたメッセージを仕事に渡す runJob。型 JobsType
    jobs/client.ts    仕事を頼む側（hc<JobsType>。届け方は SNS）
    routes/notes.ts   メモを作ったら、jobs.notes.archive.$post({ json: … })
  apps/server/src/
    app.ts            画面と API を 1 つにしたサーバ
    lambda/server.ts  API Gateway → Lambda（サーバの入口）
    lambda/jobs.ts    SQS → Lambda（仕事の入口。runJob に渡すだけ）
  infra/
    jobs.tf           仕事の通り道（SNS → SQS と DLQ → Lambda）
    notes.tf          見本だけのもの（S3 のバケットと、その権限）
  ```

- **`apps/api` は、AWS のどこで動くか（Lambda か EC2 か）を知らない。** Lambda だけの型や API（`aws-lambda` の型・`event`・`context`）は、`apps/server/src/lambda/` にだけ書く。テンプレートの「サーバのコードは、どの公開先でも動く形に保つ」に、AWS のアプリでは 1 つ足す。`apps/api/src` の model と仕事（`jobs/`）では、AWS の SDK（`@aws-sdk/*`。どこで動かしても同じ書き方で動く。依存は `apps/api/package.json` に書く）を使ってよい。クライアントは、モジュールの一番上で 1 回だけ作る（`env` も `db` も持たず、認証情報とリージョンは SDK が実行環境から取るため）。仕事が読む環境変数（`JOBS_TOPIC_ARN`・`NOTES_BUCKET`）は、仕事の入口（SQS）にはリクエストの `c.env` が無いので、そのモジュールの一番上で `process.env` から読み、無ければ throw する（`pnpm dev` と Lambda の起動で、すぐ落ちる）。
- **手元の DB は、Floci の RDS。** `pnpm dev` が、手元の Floci を Docker で起こして、その RDS につなぐ（Docker が要る。初回は `pnpm deploy:aws:local` と同じ用意で 2 分ほど）。`pnpm dev`・`pnpm db:migrate`・`pnpm db:studio`・`pnpm e2e:web` は、`tools/aws-local.mjs` の `with` を通る。`with` は、手元の AWS を用意し、サーバの秘密から DB の接続を `DATABASE_URL` に入れ（環境の `DATABASE_URL` は、手元の RDS の値で置き換わる）、`terraform output` の出力を大文字の名前の環境変数（`JOBS_TOPIC_ARN` など）にして、Floci の場所（`AWS_ENDPOINT_URL`）・にせの認証情報（`test`/`test`）・`AWS_REGION` と一緒に渡し、渡されたコマンドを流す（ホストの `AWS_` で始まる環境変数は渡さないので、本物の AWS には届かない）。`pnpm dev` で動くのは画面と API だけで、メモを作ると手元の SNS に仕事が頼まれ、Floci の Lambda が動かす。仕事の中身（`apps/api/src/jobs/`）と、Lambda に載っている側（`apps/server/src`・`infra/`）を変えたら、`pnpm deploy:aws:local` で載せ直す。
- **手元（Floci）でも本物でも、同じ `.tf` を使う。** 手元だけの設定（`endpoints`・`skip_*` など）を `.tf` に書かない。手元と本物でわざと違えているのは 2 つ（EC2 の見本 `var.ec2_example` と、`lambda/server.ts` の `AWS_ENDPOINT_URL` の分かれ道）だけで、3 つ目を足さない。
- **仕事（裏で動かす処理）を足すときは、ルートを 1 つ足すだけ**（Lambda もキューも増やさない）。
  1. `apps/api/src/jobs/index.ts` の `jobsRoute` に `.post('/<名前>', zValidator('json', …), …)` を連ねて足す（入力は zod で確かめる。終わったら `c.body(null, 204)` を返す。失敗は throw する。記録は `jobsRoute` の `onError` が `logFailure` でして 500 を返すので、`console.error(error)` で丸ごと出さない。3 回続けて失敗すると、DLQ に入る。連ねずに別の文で足すと、型 `JobsType` に載らず、頼む所で `jobs.<名前>` が型の間違いになる）。
  2. 頼む所（`routes/` など）で `jobs.<名前>.$post({ json: … })` と呼ぶ（型が合わないと `pnpm typecheck` で落ちる。見本は `routes/notes.ts`）。
  3. その仕事が AWS の何かを使うなら、仕事の Lambda の役割（`infra/jobs.tf` の `aws_iam_role.jobs`）に、別の `aws_iam_role_policy` で、使う分だけの権限を足す（見本は `infra/notes.tf`）。環境変数が要るなら、`infra/jobs.tf` の `aws_lambda_function.jobs` の `environment` と、`infra/outputs.tf`（同じ名前を小文字にして）の両方に書く。
  4. `pnpm deploy:aws:local` で載せ、`e2e/aws/` に確かめを足して `pnpm e2e:aws` を流す。
- **Lambda を足すときは、2 つだけ。** `apps/server/src/lambda/<名前>.ts` に入口を足し（`export const handler`）、`infra/` に、その Lambda の `.tf` を 1 ファイル足す（zip の `source_dir` は `dist/aws/lambda/<名前>`、`handler` は `index.handler`。形は `infra/jobs.tf` と同じで、`assume_lambda` は使い回す）。役割には、その Lambda が使う分だけの権限（手元でも、足りないと断られる）と、ログを書く権限（`logs:CreateLogStream`・`logs:PutLogEvents`。これだけは、無くても手元の Floci が断らない）を入れる。`build.aws.mjs` は触らない（`src/lambda/` の直下の `.ts` を全部、`dist/aws/lambda/<名前>/index.mjs` にする。1 入口 = 1 フォルダ = 1 つの zip。画面の静的ファイルと migration が入るのは、サーバのフォルダだけ）。`src/lambda/` の直下の `.ts` は全部入口になるので、入口でない部品は `apps/server/src/` か `apps/api/src` に置いて import する（写すと `pnpm score` の重複で下がる）。裏で動かす処理は、Lambda でなく、上の仕事として足す。
- **手元でインフラを作って直すときは、`pnpm tf:local`（terraform）と `pnpm aws:local`（aws）を使う。** 直す → `pnpm tf:local plan` → `pnpm tf:local apply -auto-approve`（付けないと、確認を聞かれて止まる）→ `pnpm aws:local …` で中を見る → `pnpm e2e:aws`。終える前に、`pnpm tf:local plan -detailed-exitcode` が 0 になることと、`pnpm tf:local fmt -check -recursive` が通ることを見る（`pnpm check` は `.tf` を見ない）。`.tf` にも、コメントは書かない。
- **`pnpm tf:local plan` は、ビルドの出力（`apps/server/dist/aws`）を読む。** Lambda のコードを足した・変えたあとは、`pnpm deploy:aws:local`（ビルドしてから載せる）を使う（計画だけなら、先に `pnpm --filter @app/server run build:aws`）。
- **`terraform` と `aws` を、ホストで直に流さない**（手元の道具は、にせの認証情報と Floci の場所だけを持つコンテナで、本物の AWS には届かない）。`.env.aws.local` に、本物の認証情報を書かない。
- **秘密の値は、一番上の `.env.aws`（本物）と `.env.aws.local`（Floci）に、Terraform の変数の名前（`TF_VAR_…`）のまま書く**（`pnpm dev` が読む `.env` とは別のファイル）。サーバの秘密の 2 つの置き場（Secrets Manager と Lambda の環境変数）と、だれに見えるかは、README の「AWS に公開する」の「サーバの秘密の置き場」。
- **`terraform output` の出力は、全部、環境変数になる。** `pnpm dev` などの `with` には大文字の名前のまま（`jobs_topic_arn` → `JOBS_TOPIC_ARN`）、通し検証（`e2e/aws/`）には `E2E_` を頭に付けて（`notes_bucket` → `E2E_NOTES_BUCKET`。`pnpm e2e:aws` が渡す）。`playwright.config.ts` が求めるのは `E2E_SERVER_URL` だけで、ほかの値は、それを使う spec が自分で求める。Lambda の環境変数に入れる値（ARN・名前など、秘密でないもの）は、同じ名前を小文字にして `infra/outputs.tf` にも出す（`pnpm dev` の API にも、同じ値が要るため）。`domain`・`server_secret`・`jobs_topic_arn` は消さない（`tools/aws-local.mjs` が、手元の AWS が載っているかの判定〔`domain` と `server_secret`〕と、`pnpm dev` の DB の接続〔`server_secret` が名前を返す、サーバの秘密〕に読み、`apps/api/src/jobs/client.ts` が `JOBS_TOPIC_ARN` を求める）。
- **見本の仕事（メモ → S3 の控え）・仕事の通り道・EC2 の見本を外すときは、README の「AWS に公開する」の「見本を外すとき」の一覧のとおりに直す**（実際に外して確かめた手順）。外したら、`pnpm check` → `pnpm deploy:aws:local` → `pnpm e2e:aws` で確かめ、README と、この節の、外した見本に触れている文も直す。
- **本物の AWS に当たるのは、`main` に入ったとき（`.github/workflows/deploy.yml`）と、`pnpm deploy:aws` を流したとき。** どちらも、人に頼まれたときだけ（`main` に入れるのも人）。確かめは、手元の Floci（`pnpm deploy:aws:local`。Docker が要る）でする。
- **端末の無い所（AI など）で `pnpm deploy:aws` を流すときは、`--yes` が要る**（無いと、差分を出して止まる）。公開までに人がすること（AWS の用意・Variables と Secrets の登録）の済み・まだは、`pnpm deploy:ready` で見る（`BETTER_AUTH_SECRET` だけは、AI が `gh secret set` で入れてよい。コマンドは `pnpm deploy:ready` が出す）。
- **RDS の `deletion_protection` は外さない。** `main` に入れると自動で当たるので、DB を作り直す計画を止めるため。消す・作り直すときの順は、README の「AWS に公開する」の「本物の DB を消すとき・作り直すとき」。
