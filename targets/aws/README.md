### AWS に公開する

AWS では、画面と API をまとめたサーバ（Lambda 1 つ）の前に、API Gateway（HTTP API）と CloudFront を置き、DB は RDS の PostgreSQL にします。作るのは [Terraform](https://developer.hashicorp.com/terraform) で、定義は `infra/` です。メモを作ると、SNS・SQS・Lambda を通って、S3 に控えが入ります（知らせの流れの見本です）。公開は 1 コマンドで、手元で試すもの（`pnpm deploy:aws:local`）と、本番（`pnpm deploy:aws`）があります。

作るもの: VPC（公開のサブネットだけ。NAT は作りません）・RDS の PostgreSQL 18（`db.t4g.micro`・20GB）・Secrets Manager の秘密（サーバが起動のときに読む、DB の接続情報とアプリの URL）・Lambda 2 つ（サーバと、控えを取るもの）・API Gateway・CloudFront・SNS・SQS（失敗したものを置くキューつき）・S3。EC2 の見本は、手元でだけ作ります。DB は一緒にできるので、別に用意する必要はありません。

**手元で試す（Floci）**: 日々の開発は `pnpm dev` で、Floci は、AWS に公開した形を手元で確かめるときに使います。[Floci](https://floci.io/floci/) は、AWS の代わりを手元で動かす道具です（無料で、登録は要りません）。本番と同じ `infra/` を、そのまま手元に載せられます。用意するものは、Docker（Docker Desktop など）だけです。`terraform` も `aws` のコマンドも、PC には入れず、Docker の中のものを使います。AI が、手元の Docker の中だけで、インフラを作って・直して・確かめられるようにするための形です。

1. `pnpm deploy:aws:local` を流します。Floci を起こし、画面とサーバのビルド → Terraform で公開、の順に進みます
2. 終わりに `手元の AWS に載せました: http://….cloudfront.localhost.floci.io:4566` と出ます。この URL をブラウザで開き、ログインの画面の「はじめての方は、アカウントを作る」から、メールアドレスとパスワードでアカウントを作って入ります（押す順は、上の「手元で動かす」と同じです）

手元で使うコマンド:

- `pnpm tf:local <引数>`: 手元の Floci に向けて、`terraform <引数>` をそのまま流します（`plan`・`apply`・`destroy`・`state list`・`output`・`fmt`・`validate` など）
- `pnpm aws:local <引数>`: 手元の Floci に向けて、`aws <引数>` をそのまま流します（`sqs list-queues`・`logs tail <ログのグループ> --since 10m`・`s3 ls` など）
- `pnpm e2e:aws`: 手元に載せたものに、通し検証を流します（`e2e/web` の確かめと、知らせの流れ・EC2 の見本の確かめ）
- `pnpm destroy:aws:local`: 手元のものを、全部消します（Floci・状態・Floci が起こしたコンテナとボリュームとネットワーク）。次の `pnpm deploy:aws:local` は、空からになります

**AI にインフラを作らせる・直させるとき**: AI は、手元のコマンドだけで、インフラを足して・直して・確かめられます。手元のコマンドは、にせの認証情報と Floci の場所しか持たないので、本物の AWS には届きません。例として、SQS のキューを 1 つ足して、見て、消します。

1. `infra/` に、新しい `.tf` を足します。たとえば `infra/extra.tf` に、次の内容を書きます

   ```hcl
   resource "aws_sqs_queue" "extra" {
     name = "${local.name}-extra"
   }
   ```

2. `pnpm tf:local plan` を流します（足した 1 つだけが出ます）
3. `pnpm tf:local apply -auto-approve` を流します（付けないと、確認を聞かれて、端末の無い実行〔AI など〕では止まります）
4. `pnpm aws:local sqs list-queues` を流して、足したキューが見えることを確かめます
5. `pnpm e2e:aws` を流します（ほかのものが壊れていないことを見ます）
6. 要らなければ、`infra/extra.tf` を消して、もう一度 `pnpm tf:local apply -auto-approve` を流します
7. 最後に `pnpm tf:local plan -detailed-exitcode` を流します（差分が無ければ、終了コードが 0 です）

Lambda を足すときは、2 つだけです。入口のファイル `apps/server/src/functions/<名前>.ts` を足すことと、`infra/` に `.tf`（その 1 ファイルを `source_file` で固める zip・ログのグループ・役割・関数・つなぎ）を足すことです。形は、`infra/server.tf` のサーバの Lambda と同じで、役割を引き受ける文（`data.aws_iam_policy_document.assume_lambda`）は、使い回せます。役割には、その Lambda が使う分の権限に加えて、ログを書く権限（`logs:CreateLogStream`・`logs:PutLogEvents`）も入れます（手元の Floci は、この権限が無くても、ログのグループを自分で作ります。手元では気づけないので、忘れずに書きます。本物の AWS で、権限が無いときの動きは、確かめていません）。`apps/server/build.aws.mjs` も `infra/server.tf` も触りません（サーバの zip は `functions/` を外してあるので、足してもサーバの Lambda は作りかえられません）。入口になるのは、`functions/` の直下の `.ts` だけです（`.DS_Store` のようなほかのファイルは拾われません。`functions/` が空でも、無くても、ビルドは通ります）。見本は `infra/events.tf` と `apps/server/src/functions/worker.ts` です。Lambda のコード（`apps/server/src`）を足した・変えたときは、`pnpm deploy:aws:local` を流します（ビルドし直してから載せます）。`pnpm tf:local plan` は、ビルドの出力（`apps/server/dist/aws`）を読むので、取ってきた直後や、コードを足した・変えたあとは、先に `pnpm deploy:aws:local`（ビルドだけなら `pnpm --filter @app/server run build:aws`）を流します。ビルドの前に流すと、`Archive creation error`（`could not archive missing file`）で止まります。途中で壊れたら、`pnpm destroy:aws:local` で空に戻して、もう一度 `pnpm deploy:aws:local` を流せます。

**見本を外すとき**: 見本の流れ（メモ → SNS → SQS → Lambda → S3）と、EC2 の見本は、使わなければ外せます。外したあとは、`pnpm check` → `pnpm deploy:aws:local`（ビルドし直してから載せます。消したものは、`terraform` が消します）→ `pnpm e2e:aws` の順に流します。次の 2 つの一覧は、実際にこのとおりに外して、どちらも通ることを確かめました（どちらを先に外しても、通ります）。

見本の流れ（メモ → SNS → SQS → Lambda → S3）を外すとき（`terraform` は 12 個を消して、2 つ［サーバの Lambda と、その役割のポリシー］を直します。`pnpm e2e:aws` は、1 本減ります）:

1. 消すファイル: `apps/server/src/notesEvents.ts`・`apps/server/src/functions/worker.ts`・`infra/events.tf`・`e2e/aws/notes-events.spec.ts`
2. `apps/server/src/lambda.ts`: `import { Hono } from 'hono'` と `import { publishCreatedNote } from './notesEvents'` を消し、最後を `export const handler = handle(createServer(db))` にします
3. `infra/server.tf`: `server_environment` の `NOTES_TOPIC_ARN` の行と、`aws_iam_policy_document.server` の `sns:Publish` の文を消します
4. `infra/outputs.tf`: `notes_bucket` を消します
5. 使わなくなった依存を外して、`pnpm install` を流します: `apps/server/package.json` の `@aws-sdk/client-s3`・`@aws-sdk/client-sns`・`@types/aws-lambda`、`e2e/aws/package.json` の `@aws-sdk/client-s3`
6. `apps/server/build.aws.mjs` は、触りません（`external` に SDK が残っていても動きます。あとで足す Lambda が S3 や SNS を使うときに、そのまま使えます）
7. 文書: この README と `CLAUDE.md` の AWS の節から、見本の流れ（SNS・SQS・S3・`notesEvents.ts`・`worker.ts`・`notes_bucket`・`notes-worker`）に触れている文を消します（作るものの説明・`pnpm e2e:aws` の説明・Lambda の見本の場所・空から作られる数など）

EC2 の見本を外すとき（`terraform` は 2 つ［インスタンスとセキュリティグループ］を消します。`pnpm e2e:aws` は、1 本減ります。両方を外すと、6 本が 4 本になります）:

1. 消すファイル: `infra/ec2.tf`・`infra/ec2-user-data.sh`・`e2e/aws/ec2-example.spec.ts`
2. `infra/variables.tf`: `variable "ec2_example"` を消します
3. `compose.aws.yaml`: `terraform` の `TF_VAR_ec2_example: 'true'` の行を消します。`floci` の `FLOCI_SERVICES_EC2_…` の 4 行（2200〜2203 番）は、消さなくても動きます（消すと、次の `pnpm deploy:aws:local` で Floci が作り直されます。載せたものは残ります）
4. 文書: この README と `CLAUDE.md` の AWS の節から、EC2 の見本（`var.ec2_example`・2203 番・手元と本物でわざと違えているものの 1 つ目など）に触れている文を消します

手元で試すときに知っておくこと:

- 空からの `pnpm deploy:aws:local` は、イメージが手元にあれば 2 分ほどです（37 個を作ります）。コードだけを変えたときは 20 秒ほど、`pnpm e2e:aws` は 10 秒ほどです。初めての PC では、Floci と、Lambda・PostgreSQL・Terraform・AWS CLI などの Docker イメージ（合わせて 2GB ほど）を取るので、回線によって数分かかります（確かめた PC にはイメージがあったので、取る時間は測っていません）。Floci の版は `compose.aws.yaml` で 2.7.0 に決めてあります。Lambda の実行環境は `infra/locals.tf` の `lambda_runtime`（`nodejs26.x`）です
- 待ち時間（測った値）: SQS のキューは、作るのに 25 秒・消すのに 40 秒ほどかかります（SNS から受けるキューは、キューのポリシーにも 25 秒かかるので、足すと 50 秒ほどです）。RDS は 80 秒ほど、CloudFront は 30 秒ほど、Lambda のコードの入れかえは 6 秒ほどです。止まったように見えても、待ちます
- 手元用の秘密の値は、リポジトリの一番上の `.env.aws.local` に、Terraform の変数の名前（`TF_VAR_…`）のまま入ります（git には入りません。`pnpm dev` が読む `.env` とは別のファイルです）。GitHub から取ってきた直後には無いので、先に `pnpm deploy:aws:local` を流してください（無ければ作ります）。先に `pnpm tf:local` を流すと、Docker Compose が `.env.aws.local` を読み込めない（`Failed to load`）と言って止まります
- 手元でも、CloudFront を通ります（CloudFront → API Gateway → Lambda）。CloudFront の名前は、公開の DNS が `127.0.0.1` を返すことに頼っています。キャッシュの動きは、手元では確かめていません
- 権限（IAM）は、手元でも確かめます。確かめたのは、Lambda の役割に、S3 への書き込みと、SNS への送信の権限が無いと、本物の AWS と同じ名前で断られることです（SNS への送信は `AuthorizationError`〔403〕、S3 への書き込みは `AccessDenied`。どちらも、Lambda のログに出ます）。ほかの権限や条件の組み合わせは、確かめていません。Terraform と `aws` のコマンド（にせの認証情報）は、権限で止められません
- Terraform の状態は、Floci の S3（バケット `terraform-state`）に置きます。Floci を空にすると、状態も一緒に消えます
- 手元と本物で、わざと違えているのは 2 つだけです。1 つ目は EC2 の見本（`infra/ec2.tf`）で、手元の道具のコンテナだけが `TF_VAR_ec2_example=true` を持ち、本物の既定では作りません。2 つ目は、`apps/server/src/lambda.ts` が、Lambda の環境変数 `AWS_ENDPOINT_URL`（Floci だけが入れます）の有無で、DB への TLS（手元は使わず、本物は使って証明書を検証します）と、自分の URL（手元は `http://<CloudFront の名前>:4566`、本物は `https://<CloudFront の名前>`）を決めることです。`infra/` の `.tf` には、手元だけの設定を書きません
- EC2 の見本の中身は、Docker のコンテナです。`http://127.0.0.1:2203` で開きます（`public_ip` は `127.0.0.1` になるので、出力の値はそのまま使えません）。公開したものと DB の中身・状態は、Floci を止めても残りますが、EC2 の見本だけは、Floci を起こし直すと止まったままになり、Terraform は気づきません（`plan` の差分は 0 のままです）。戻すときは、`pnpm tf:local apply -replace='aws_instance.example[0]' -auto-approve` を流します。戻したあと、開けるようになるまで 20 秒ほどかかります。EC2 の見本だけが落ちているとき、`pnpm e2e:aws` は 70 秒ほどかかります（待ってから落ちます）
- 黙って通るところがあります。SNS への送信は、受け取り手（購読）が無くても成功します（気づけるのは `pnpm e2e:aws` です）。CloudFront の `redirect-to-https` は、手元では http のまま応えます
- Floci は 4566 番と 7001〜7099 番と 2200〜2203 番と 4500 番（画面。下を見てください）を使い、ECR のリポジトリを作ると 5100 番も使うので（ECR の登録所のコンテナは、リポジトリを消しても、Floci を止めても動いたままです。`pnpm destroy:aws:local` で消えます）、ほかのプロジェクトの Floci や LocalStack と同時には起こせません。どれも、この PC の中（`127.0.0.1`）からだけ届くようにしてあります（Floci は Docker を操作できるので、同じネットワークのほかの機器には開けません）
- 同じ値が 2 か所にあるものがあります。状態のバケット名（`terraform-state`）・4566 番・名前空間（Docker のリソースに付く印。プロジェクトの名前）は、`compose.aws.yaml` と `tools/aws-local.mjs` の 2 か所に、EC2 の見本の 2203 番は、`compose.aws.yaml` と `e2e/aws/ec2-example.spec.ts` の 2 か所にあります。変えるときは、それぞれ両方を直します
- 片付けは `pnpm destroy:aws:local` です。`docker compose -f compose.aws.yaml down -v` だけでは、道具のコンテナのボリューム 2 つと、RDS のボリュームと、EC2 の見本のコンテナと、Floci が作ったネットワークの、5 つが残ります（ECR を使ったあとは、ECR の登録所のコンテナとボリュームも残ります）。Floci だけを止めるなら `docker compose -f compose.aws.yaml down` です（載せたものは残ります）。止めたあとは、`pnpm deploy:aws:local` で起こし直します（載せたものは残っているので、20 秒ほどです）
- Floci の画面（Web コンソール）で、作ったもの（Lambda・SQS・SNS・S3・RDS・EC2・CloudFront など）の一覧が見えます。`http://localhost:4566/_floci/ui` を 1 回開くと、画面のコンテナ（`floci/floci-ui`。133MB ほど）が起き、`http://localhost:4500` で開けます。手元にイメージが無ければ、はじめて開くときに取ります（確かめた PC には手元にあったので、取るところは確かめていません）。画面は、フォントを `fonts.googleapis.com` と `fonts.gstatic.com` から取るので、開くときだけ、外のサーバにもつながります。認証は無く、画面から作る・消す・直すもできてしまい、Terraform の状態と食い違います。見るために使い、変えるときは `infra/` を直します。Floci を止めると、一緒に消えます
- 作ったものの名前は、`pnpm tf:local output`（`domain`・`notes_bucket`・`server_log_group`）で見つけます。控えを置くバケットの名前は `notes_bucket` で、中は、`pnpm aws:local s3 ls --recursive s3://<バケットの名前>` で見ます（メモを作ると、`notes/<id>.json` が入ります）
- 動かないときは、`docker compose -f compose.aws.yaml logs floci` を見ます。Lambda のログは、`pnpm aws:local logs tail <ログのグループ> --since 10m` で読めます。ログのグループは、サーバが `/aws/lambda/<アプリの名前>-server`、控えを取る Lambda が `/aws/lambda/<アプリの名前>-notes-worker` で、一覧は `pnpm aws:local logs describe-log-groups` で見ます（どちらの Lambda も、うまくいっているときは何も出しません）
- 確かめた環境は、Apple Silicon の Mac と Docker Desktop です。Intel の Mac・Windows・Linux は、確かめていません（Lambda と EC2 の見本は、arm64 のものを動かします）。手元で確かめられるのは、定義が通ることと、動くことまでです。料金と、本物の CloudFront・RDS の動きは、本物の AWS で確かめます

**本番に公開する**: この定義は、手元の Floci でだけ確かめていて、本物の AWS には、まだ出して確かめていません。はじめて出すときは、`terraform apply` が見せる計画を読んでから進めてください。用意するものは、AWS のアカウントと、手元の認証情報（`aws configure` か、環境変数 `AWS_PROFILE`）と、ホストの `terraform`（[入れ方](https://developer.hashicorp.com/terraform/install)）と、Terraform の状態を置く S3 のバケット（先に 1 回だけ、自分で作ります）です。

1. リポジトリの一番上の `.env.aws` に、`TF_VAR_better_auth_secret`（作るときに自動で入っていて、git には入りません）・`TF_STATE_BUCKET`（状態を置く S3 のバケットの名前）・`AWS_REGION`（公開するリージョン。例: `ap-northeast-1`）を書きます。リージョンを書くのは、Terraform の状態の置き場が、リージョンを環境変数から取るためです（意図しないリージョンに出さないためでもあります）。Google や GitHub でログインするなら、`TF_VAR_google_client_id` と `TF_VAR_google_client_secret`、`TF_VAR_github_client_id` と `TF_VAR_github_client_secret` も足します
2. `pnpm deploy:aws` を流します。画面とサーバのビルド → `terraform init` → `terraform apply` の順に進みます（確認は、Terraform が聞きます）。終わりに `公開できました: https://….cloudfront.net` と出ます。ここまで済むと、ログインできるようになります
3. Google や GitHub でログインするなら、それぞれの callback URL を `<その URL>/api/auth/callback/google`・`<その URL>/api/auth/callback/github` にします

本番で知っておくこと:

- **費用がかかります。** RDS は、動かしているあいだずっと料金がかかります（インスタンスと保存領域の分）。Secrets Manager の秘密にも、月ごとの料金がかかります。Lambda・API Gateway・CloudFront は、使った分です。API Gateway（HTTP API）は、リクエストの数に応じた料金がかかります（[料金のページ](https://aws.amazon.com/api-gateway/pricing/)）。金額は AWS の料金のページで確かめてください。使わないときは、片付けます
- 片付け: `.env.aws` の値を環境に出して（`set -a; . ./.env.aws; set +a`）、`terraform -chdir=infra destroy` を流します（確認が出ます。`pnpm deploy:aws` で `init` を済ませた PC の場合です。ほかの PC では、先に `terraform -chdir=infra init -backend-config=bucket=$TF_STATE_BUCKET` を流します）。DB の最後のスナップショットが残ります（消すまで保存の料金がかかります）。名前は `<アプリの名前>-final` で決まっているので、もう一度作って消すときは、前のスナップショットを先に消してください（同じ名前があると、消すところで止まる見込みです。手元の Floci は最後のスナップショットを作らないので、手元でも本物でも、確かめていません）
- Terraform の状態には、`TF_VAR_better_auth_secret` や DB のパスワードも入ります。状態を置くバケットは、暗号化して、アクセスできる人を絞ってください
- Lambda に渡すのは、`infra/server.tf` の `server_environment` にある値のうち、値のあるものだけです。`NODE_ENV` は渡していないので、better-auth のログインの試行の回数の制限（`NODE_ENV` が `production` のときだけ効きます）は、このままでは効きません。`server_environment` に `NODE_ENV = "production"` を足すと効きます。効かせても、CloudFront と API Gateway を通った `X-Forwarded-For` が複数の値になると、better-auth は信頼せず、数えが利用者ごとにならず全員で 1 つになります。本物の AWS では、どちらも確かめていません
- API Gateway の URL は、CloudFront を通さずに直接呼ばれても応えます
- ログは CloudWatch Logs に入り、30 日で消えます（`infra/server.tf` の `retention_in_days`）
- 自分のドメインで出すときは、`infra/cdn.tf` の CloudFront に、ドメイン名と証明書を足し、`infra/database.tf` の秘密の `domain` をそのドメインにします（Lambda は、起動のときに、ここから自分の URL を組み立てます）

**サーバの秘密の置き場**: DB の接続情報と、アプリの URL（`domain`）は、Secrets Manager の秘密（`infra/database.tf`）に入り、サーバが起動のときに読みます。`BETTER_AUTH_SECRET` と、Google・GitHub でのログインの秘密（`TF_VAR_google_client_id` など。値のあるものだけ）は、Lambda の環境変数に入ります（`infra/server.tf` の `server_environment`）。AWS が保存のときに暗号化しますが、Lambda の設定を読める権限を持つ人には、値が見えます。Terraform の状態のファイルにも入ります（状態を置くバケットの扱いは、上の「本番で知っておくこと」に書きました）。値を変えて `pnpm deploy:aws` を流すと、その公開で、サーバの Lambda の設定が更新されて、新しい値に切りかわります。

**AWS での DB**: RDS の PostgreSQL です（`infra/database.tf` で、サーバと一緒に作ります）。接続の情報（ホスト・利用者・パスワード）は Secrets Manager の秘密に入り、Lambda が起動のときに読みます。DB の接続情報として、Lambda に渡すのは、秘密の場所（`SERVER_SECRET_ARN`）だけなので、`.env.aws` に DB の接続文字列は要りません。

- migration は、Lambda が起動のときに当てます（`apps/api/migrations/` をサーバと一緒に束ねます）。何台かが同時に起きても、PostgreSQL のロック（advisory lock）で 1 台ずつ当てるので、壊れません
- 表を変えたら、`pnpm db:generate` → 中身を読んでコミット → `pnpm deploy:aws` の順です。新しい Lambda が最初に動くときに当たります。そのとき古い Lambda がまだ動いていることがあるので、列を消す・名前を変える変更は、2 回に分けて公開します
- Lambda は、動いている入れ物 1 つにつき、DB への接続を 2 本まで持ちます（1 本は、migration の排他に使います）。DB の接続の上限は、インスタンスの大きさで決まります。同時に動く Lambda の数 × 2 が、上限を超えないようにします
- 本物の DB への接続は TLS で、証明書を検証します。Node.js 20 以降の Lambda は、環境変数 `NODE_EXTRA_CA_CERTS=/var/runtime/ca-cert.pem` を入れないと、RDS の証明書（Amazon のもの）を読まないので、`infra/server.tf` で入れています。手元の Floci では、TLS を使いません

**DB の置き方（RDS）**: DB は、インターネットから届く置き方にしています（公開のサブネットに置き、`publicly_accessible` で、5432 番を全体に開けています）。Lambda を VPC に入れると、Google や GitHub でのログインのような外向きの通信に NAT（動かしているあいだずっと料金がかかる）が要るので、それを作らずに済ませるための選び方です。

- 守りは、本物の DB への接続を TLS に限り、Lambda が証明書を検証することと、パスワードが Terraform の作る 30 文字のでたらめな値で、Secrets Manager の秘密と状態にしか無いことです。ただ、ポートが開いているので、閉じた置き方よりは、パスワードの総当たりに向き合います
- 閉じた置き方にするときは、`infra/` で、DB を外から届かないサブネットに置き、`publicly_accessible` と 5432 番の許可を外し、Lambda を同じ VPC に入れます。そのうえで、Lambda から外（Secrets Manager・Google・GitHub）へ出る道（NAT か、VPC エンドポイント）が要ります
