## AWS

- **場所**: 定義は `infra/`（Terraform）、サーバの入口は `apps/server/src/lambda.ts`、そのほかの Lambda の入口は `apps/server/src/functions/`、手元の設定は `compose.aws.yaml`、通し検証は `e2e/aws/`。見本は、知らせの流れの `infra/events.tf` と `apps/server/src/functions/worker.ts`、通し検証の `e2e/aws/notes-events.spec.ts`。
- **サーバの入口は `lambda.ts`（Lambda）。** Lambda だけの型や API は、`lambda.ts` と `functions/` 以外に書かない。起動のときに秘密（サーバが読む設定）を読み、migration を当ててから、`app.ts` の `createServer(db)` を Lambda の形で返す。
- **AWS の部品（`hono/aws-lambda`）は使わない。** Hono 5 で `hono` の外に出たため、`hono/aws-lambda` は無い。使うのは `@hono/aws-lambda`。
- **手元（Floci）でも本物でも、同じ `.tf` を使う。** 手元だけの設定（`endpoints`・`skip_*` など）を `.tf` に書かない。手元と本物でわざと違えているのは 2 つ（EC2 の見本 `var.ec2_example` と、`lambda.ts` の `AWS_ENDPOINT_URL` の分かれ道）だけで、3 つ目を足さない。
- **Lambda を足すときは、2 つだけ。** `apps/server/src/functions/<名前>.ts` に入口を足し（ビルドが `dist/aws/functions/<名前>.mjs` を作る）、`infra/` に、その 1 ファイルを zip にして（`source_file` は `dist/aws/functions/<名前>.mjs`、`handler` は `<名前>.handler`）、関数と、その Lambda が使う分だけの権限を持つ役割（手元でも、足りないと断られる）を足す。`build.aws.mjs` と `infra/server.tf` は触らない。`src/functions/` には入口だけを置き、Lambda どうしで同じ部品が要るときは、`apps/server/src/` に 1 つ置いて import する（写すと `pnpm score` の重複で下がる）。
- **手元でインフラを作って直すときは、`pnpm tf:local`（terraform）と `pnpm aws:local`（aws）を使う。** 直す → `pnpm tf:local plan` → `pnpm tf:local apply -auto-approve`（付けないと、確認を聞かれて止まる）→ `pnpm aws:local …` で中を見る → `pnpm e2e:aws` で通しで確かめる。終える前に、`pnpm tf:local plan -detailed-exitcode` が 0 になることと、`pnpm tf:local fmt -check -recursive` が通ることを見る（`pnpm check` は `.tf` を見ない）。`.tf` にも、コメントは書かない。
- **`pnpm tf:local plan` は、ビルドの出力（`apps/server/dist/aws`）を読む。** Lambda のコードを足した・変えたあとは、`pnpm deploy:aws:local`（ビルドしてから載せる）を使う。計画だけ先に見たいときは、`pnpm --filter @app/server run build:aws` → `pnpm tf:local plan`。
- **`terraform` と `aws` を、ホストで直に流さない。** 手元の道具は、にせの認証情報と Floci の場所だけを持つコンテナで、本物の AWS には届かない。`.env.aws.local` に、本物の認証情報を書かない。
- **秘密の値は、一番上の `.env.aws`（本物）と `.env.aws.local`（Floci）に、Terraform の変数の名前（`TF_VAR_…`）のまま書く。** `pnpm dev` が読む `.env` とは別のファイル。
- **本物の AWS に触る `pnpm deploy:aws` は、人に頼まれたときだけ流す。** 確かめは、手元の Floci（`pnpm deploy:aws:local`。Docker が要る）でする。
