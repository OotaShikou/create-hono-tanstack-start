### AWS に公開する

AWS では、画面と API をまとめたサーバ（Lambda 1 つ）の前に、API Gateway（HTTP API）と CloudFront を置き、DB は RDS の PostgreSQL にします。作るのは [Terraform](https://developer.hashicorp.com/terraform) で、定義は `infra/` です。「何をするか」は `apps/api`、「どこで動かすか」は `apps/server/src/<場所>/`（いまは `lambda/`）、「どうつなぐか」は `infra/` に書きます。裏で動かす処理（仕事）は、`apps/api/src/jobs/` に Hono のルートとして書き、頼む側は Hono RPC のクライアントで呼びます（SNS → SQS → Lambda を通ります。見本は、メモを作ると S3 に控えが入る仕事です）。公開は、手元で試すもの（`pnpm deploy:aws:local`）と、本番（`main` にマージすると GitHub から公開されます。PC から手で流すなら `pnpm deploy:aws`）があります。

作るもの: VPC（公開のサブネットだけ。NAT は作りません）・RDS の PostgreSQL 18（`db.t4g.micro`・20GB）・Secrets Manager の秘密（サーバが起動のときに読む、DB の接続情報とアプリの URL）・Lambda 2 つ（サーバと、仕事を動かすもの）・API Gateway・CloudFront・SNS・SQS（失敗したものを置くキューつき）・S3（見本の仕事の控え）。EC2 の見本は、手元でだけ作ります。DB は一緒にできるので、別に用意する必要はありません。

**手元の DB（Floci の RDS）**: `pnpm dev` は、手元の Floci（AWS の代わりを手元で動かす道具。くわしくは、下の「手元で試す（Floci）」）を Docker で起こして、その中の RDS（PostgreSQL）につなぎ、画面と API を動かします。Docker（Docker Desktop など）が要ります。

- 初回の `pnpm dev` は、手元の AWS に何も載っていないので、`pnpm deploy:aws:local` と同じこと（画面とサーバのビルド → Terraform で公開）を先にします。2 分ほど（Docker のイメージを手元に取るときは、さらに数分）かかります。載っているあとの `pnpm dev` は、何も載せ直さず、数秒で起きます
- `pnpm dev` を止めても、Floci は動いたままです（次の `pnpm dev` を速くするため）。Floci だけを止めるなら `docker compose -f compose.aws.yaml stop floci` で、止めても、次の `pnpm dev` が起こし直し、RDS もデータも戻ります（十数秒）。載せたものごと消して空に戻すのは `pnpm destroy:aws:local` です（アカウントやメモも消えます）
- DB の接続の情報は、Lambda と同じ Secrets Manager のサーバの秘密から `pnpm dev` が読み、`DATABASE_URL` にして API に渡します（値は画面に出ません）。あわせて、`terraform output` の出力（仕事を頼む SNS のトピックなど）を、大文字の名前の環境変数（`jobs_topic_arn` → `JOBS_TOPIC_ARN`）にして渡します。AWS への道は、Floci の場所（`AWS_ENDPOINT_URL`）とにせの認証情報（`test`/`test`）と `AWS_REGION` だけで、ホストの `AWS_` で始まる環境変数は渡さないので、本物の AWS には届きません。`pnpm db:migrate` と `pnpm db:studio` も、この RDS が相手です。環境に `DATABASE_URL` があっても、手元の RDS の値で置き換えるので、上の「表を変えたとき」の最後の文（`DATABASE_URL='<公開先の接続文字列>' pnpm db:migrate`）は、AWS では使えません（本物の RDS には、Lambda が起動のときに当てます）
- Lambda が使う RDS と同じものなので、`pnpm dev` で作ったアカウントやメモは、手元の Lambda からも見えます。migration は、`pnpm dev` と Lambda のどちらが先でも、壊れません（同じ記録の表を使い、当たっているものは当て直さないため）
- `pnpm dev` で動くのは、画面と API だけです。メモを作ると、API が手元の SNS に仕事を頼み、Floci の Lambda が動かして、S3 に控えを置きます（`pnpm dev` のあいだも、AWS の部品が手元にあります）。仕事の中身（`apps/api/src/jobs/`）と、Lambda に載っている側（`apps/server/src` と `infra/`）を変えたときは、`pnpm deploy:aws:local` で載せ直します（仕事は Floci の Lambda が動かすので、`pnpm dev` を起こしたままでは変わりません）
- Floci を用意できないとき（Docker が動いていない・番号がほかで使われている）は、分かる文を出して止まります。直したら、もう一度 `pnpm dev` を流します

**手元で試す（Floci）**: Lambda に載せた形（CloudFront → API Gateway → Lambda）を手元で確かめるときは、`pnpm deploy:aws:local` を使います。[Floci](https://floci.io/floci/) は、AWS の代わりを手元で動かす道具です（無料で、登録は要りません）。本番と同じ `infra/` を、そのまま手元に載せられます。用意するものは、Docker（Docker Desktop など）だけで、`terraform` も `aws` のコマンドも、PC には入れず、Docker の中のものを使います（AI が、手元の Docker の中だけで、インフラを作って・直して・確かめられるようにするための形です）。手元の AWS を用意するとき、外から取るものが 2 つあります。Docker のイメージ（Floci・Terraform・AWS CLI。手元に無いとき）と、`terraform init` が取る Terraform のプロバイダ（`infra/versions.tf` の `aws`・`archive`・`random`。HashiCorp の配布元の `registry.terraform.io` から。取ったものは、Docker のボリュームに残ります）です。外につながらない環境では、これが取れるまで、手元の AWS は用意できません。

1. `pnpm deploy:aws:local` を流します。Floci を起こし、画面とサーバのビルド → Terraform で公開、の順に進みます
2. 終わりに `手元の AWS に載せました: http://….cloudfront.localhost.floci.io:4566` と出ます。この URL をブラウザで開き、ログインの画面の「はじめての方は、アカウントを作る」から、メールアドレスとパスワードでアカウントを作って入ります（押す順は、上の「手元で動かす」と同じです）

手元で使うコマンド:

- `pnpm tf:local <引数>`: 手元の Floci に向けて、`terraform <引数>` をそのまま流します（`plan`・`apply`・`destroy`・`state list`・`output`・`fmt`・`validate` など）
- `pnpm aws:local <引数>`: 手元の Floci に向けて、`aws <引数>` をそのまま流します（`sqs list-queues`・`logs tail <ログのグループ> --since 10m`・`s3 ls` など）
- `pnpm e2e:web`: 手元の AWS を用意してから、画面の通し検証を、手元の `pnpm dev`（Floci の RDS が相手）に対して流します（用意の時間が、通し検証の待ち時間に入らないようにするためです）
- `pnpm e2e:aws`: 手元に載せたものに、通し検証を流します（`e2e/web` の確かめと、見本の仕事・EC2 の見本の確かめ）
- `pnpm destroy:aws:local`: 手元のものを、全部消します（Floci・状態・Floci が起こしたコンテナとボリュームとネットワーク）。次の `pnpm dev` や `pnpm deploy:aws:local` は、空からになります。RDS の中身（`pnpm dev` で作ったアカウントやメモ）も消えます

**AI にインフラを作らせる・直させるとき**: 手元のコマンドは、にせの認証情報と Floci の場所しか持たないので、本物の AWS には届きません。例として、SQS のキューを 1 つ足して、見て、消します。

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

**仕事を足すとき**: 裏で動かす処理は、Lambda もキューも増やさず、ルートを 1 つ足すだけです（SNS → SQS → Lambda を通ります。決まりは `docs/rules.md` の AWS の節。見本は `apps/api/src/jobs/index.ts` と `infra/notes.tf`）。

1. `apps/api/src/jobs/index.ts` の `jobsRoute` に、`.post('/<名前>', zValidator('json', …), …)` を連ねて足します（入力は zod で確かめ、終わったら `c.body(null, 204)` を返し、失敗は throw します（`jobsRoute` の `onError` が `logFailure` で記録して 500 を返します）。3 回続けて失敗すると、DLQ〔失敗したものを置くキュー〕に入ります。連ねずに別の文で足すと、型 `JobsType` に載らず、頼む所で `jobs.<名前>` が型の間違いになります）
2. 頼む所で `jobs.<名前>.$post({ json: … })` と呼びます（型が合わないと `pnpm typecheck` で落ちます。見本は `apps/api/src/routes/notes.ts`）
3. その仕事が AWS の何かを使うなら、仕事の Lambda の役割に、別の `aws_iam_role_policy` で、使う分だけの権限を足します（見本は `infra/notes.tf`）。環境変数が要るなら、`infra/jobs.tf` の `aws_lambda_function.jobs` の `environment` と、`infra/outputs.tf`（同じ名前を小文字にして）の両方に書きます（出力は、`pnpm dev` と `pnpm e2e:aws` が環境変数にして渡します）。仕事が読む環境変数は、`apps/api/src/jobs/index.ts` のモジュールの一番上で読み、無ければ throw します
4. `pnpm deploy:aws:local` で載せ、`e2e/aws/` に確かめを足して `pnpm e2e:aws` を流します

- 仕事の Lambda は、`apps/server/src/lambda/jobs.ts` の 1 つだけで、届いたメッセージ（道と本文）を `runJob` に渡します。`runJob` が、道に合うルートを呼び、失敗（ルートが無い・入力の間違い・中の throw）は throw し直すので、SQS がやり直し、3 回続けて失敗すると DLQ に入ります
- 頼む側（`apps/api/src/jobs/client.ts`）は、HTTP の代わりに SNS に出す関数を `fetch` に渡した `hc` です。届いたことだけを表す応答（202）を返すので、仕事の結果は読めません。メモを作る API は、頼めなかったときも 201 を返し、失敗は記録に残します（`logFailure`）
- 仕事の中身は Floci の Lambda が動かすので、`pnpm dev` を起こしたままでは変わりません。変えたら `pnpm deploy:aws:local` を流します

**Lambda を足すとき**: 入口のファイル `apps/server/src/lambda/<名前>.ts` と、`infra/` の `.tf`（その Lambda の zip・ログのグループ・役割・関数・つなぎ）の 2 つだけを足します（決まりは `docs/rules.md` の AWS の節。形は `infra/jobs.tf`）。裏で動かす処理は、Lambda を足さず、上の「仕事を足すとき」で足します。

- ログを書く権限（`logs:CreateLogStream`・`logs:PutLogEvents`）が無くても、手元の Floci はログのグループを自分で作るので、手元では気づけません
- ビルド（`apps/server/build.aws.mjs`）は、`src/lambda/` の直下の `.ts` を 1 つずつ入口にして、`dist/aws/lambda/<名前>/index.mjs` に出します（1 入口 = 1 フォルダ = 1 つの zip）。画面の静的ファイルと migration が入るのは、サーバのフォルダ（`dist/aws/lambda/server/`）だけです。zip は、そのフォルダを `source_dir` で固め、`handler` は `index.handler` です。サーバの zip はサーバのフォルダだけなので、Lambda を足しても、サーバの Lambda は作りかわりません。入口になるのは `src/lambda/` の直下の `.ts` だけで（`.DS_Store` のようなほかのファイルは拾われません）、入口でない部品は `apps/server/src/` か `apps/api/src` に置いて import します
- `pnpm tf:local plan` を、取ってきた直後や、Lambda のコード（`apps/server/src`）・仕事（`apps/api/src/jobs/`）を足した・変えたあと、ビルドの前に流すと、`Archive creation error`（`could not archive missing directory`）で止まります。先に `pnpm deploy:aws:local`（ビルドだけなら `pnpm --filter @app/server run build:aws`）を流します
- 途中で壊れたら、`pnpm destroy:aws:local` で空に戻して、もう一度 `pnpm deploy:aws:local` を流せます

**見本を外すとき**: 見本の仕事（メモ → S3 の控え）と、EC2 の見本は、使わなければ外せます。見本の仕事は、仕事の通り道（SNS → SQS → Lambda。`apps/api/src/jobs/` と `infra/jobs.tf`）を残して外す形と、通り道ごと外す形があります。外したあとは、`pnpm check` → `pnpm deploy:aws:local`（ビルドし直してから載せます。消したものは、`terraform` が消します）→ `pnpm e2e:aws` の順に流します。次の 3 つの一覧は、実際にこのとおりに外して、どれも通ることを確かめました（1 つめ → 2 つめ → 3 つめの順に、続けて外しました）。

見本の仕事（メモ → S3 の控え）だけを外し、仕事の通り道は残すとき（`terraform` は 3 個を消して、2 つ［サーバの Lambda と、仕事の Lambda］を直します。`pnpm e2e:aws` は、1 本減ります）:

1. 消すファイル: `infra/notes.tf`・`e2e/aws/notes-archive.spec.ts`
2. `apps/api/src/jobs/index.ts`: `/notes/archive` のルートと、その入力の `noteSchema`・S3 のクライアント・`NOTES_BUCKET` を読む所（`BUCKET_MISSING` も）・S3 と `zValidator` の import を消し、`jobsRoute` は `onError` だけにします（`JobsType` と `runJob` は残ります）
3. `apps/api/src/routes/notes.ts`: `jobs`・`$post`・`.catch`・`logFailure` を含む行（import の 2 行と、メモを作ったあとの 3 行）を消します（テンプレートの `notes.ts` と同じになります）
4. `infra/jobs.tf`: `aws_lambda_function.jobs` の `environment` のブロックを消します
5. `infra/outputs.tf`: `notes_bucket` を消します
6. 使わなくなった依存を外して、`pnpm install` を流します: `apps/api/package.json` と `e2e/aws/package.json` の `@aws-sdk/client-s3`
7. `apps/server/build.aws.mjs` は、触りません（`external` に SDK が残っていても動きます。あとで足す仕事が S3 や SNS を使うときに、そのまま使えます）
8. 文書: この README と `docs/rules.md` の AWS の節から、見本の仕事（S3・`notes.tf`・`notes_bucket`・`notes-archive.spec.ts`・メモ → S3 の控え）に触れている文を消します

仕事の通り道ごと外すとき（上の続き。`terraform` は 10 個を消して、2 つ［サーバの Lambda と、その役割のポリシー］を直します。`pnpm e2e:aws` の本数は、変わりません）:

1. 消すファイル: `apps/api/src/jobs/`（`index.ts` と `client.ts`）・`apps/server/src/lambda/jobs.ts`・`infra/jobs.tf`
2. `infra/server.tf`: `server_environment` の `JOBS_TOPIC_ARN` の行と、`aws_iam_policy_document.server` の `sns:Publish` の文を消します
3. `infra/outputs.tf`: `jobs_topic_arn` を消します
4. 使わなくなった依存を外して、`pnpm install` を流します: `apps/api/package.json` の `@aws-sdk/client-sns` と `exports` の `./jobs`、`apps/server/package.json` の `@types/aws-lambda`
5. 文書: この README と `docs/rules.md` の AWS の節から、仕事（`jobs/`・`runJob`・`JOBS_TOPIC_ARN`・`jobs.tf`・`lambda/jobs.ts`・SNS・SQS）に触れている文を消します

EC2 の見本を外すとき（`terraform` は 2 つ［インスタンスとセキュリティグループ］を消します。`pnpm e2e:aws` は、1 本減ります。見本の仕事（1 つめ）も外すと、6 本が 4 本になります）:

1. 消すファイル: `infra/ec2.tf`・`infra/ec2-user-data.sh`・`e2e/aws/ec2-example.spec.ts`
2. `infra/variables.tf`: `variable "ec2_example"` を消します
3. `compose.aws.yaml`: `terraform` の `TF_VAR_ec2_example: 'true'` の行を消します。`floci` の `FLOCI_SERVICES_EC2_…` の 4 行（2200〜2203 番）は、消さなくても動きます（消すと、次の `pnpm deploy:aws:local` で Floci が作り直されます。載せたものは残ります）
4. 文書: この README と `docs/rules.md` の AWS の節から、EC2 の見本（`var.ec2_example`・2203 番・手元と本物でわざと違えているものの 1 つ目など）に触れている文を消します

手元で試すときに知っておくこと:

- 時間の目安: 空からの `pnpm deploy:aws:local` は、イメージが手元にあれば 2 分ほど（38 個を作ります。初回の `pnpm dev` も、同じ用意をするので、同じ時間です）、コードだけを変えたときは 20 秒ほど、`pnpm e2e:aws` は 10 秒ほどです。初めての PC では、Floci と、Lambda・PostgreSQL・Terraform・AWS CLI などの Docker イメージ（合わせて 2GB ほど）を取るので、回線によって数分かかります。SQS のキューは作るのに 25 秒・消すのに 40 秒ほど（SNS から受けるキューは 50 秒ほど）、RDS は 80 秒ほど、CloudFront は 30 秒ほど、Lambda のコードの入れかえは 6 秒ほどかかるので、止まったように見えても待ちます
- Floci の版は `compose.aws.yaml` で 2.7.0 に、Lambda の実行環境は `infra/locals.tf` の `lambda_runtime`（`nodejs26.x`）に決めてあります
- 手元用の秘密の値は、リポジトリの一番上の `.env.aws.local` に、Terraform の変数の名前（`TF_VAR_…`）のまま入ります（git には入らず、`pnpm dev` が読む `.env` とは別のファイル）。無ければ `pnpm dev` か `pnpm deploy:aws:local` が作るので、取ってきた直後は先にどちらかを流します（先に `pnpm tf:local` を流すと、Docker Compose が `.env.aws.local` を読み込めない〔`Failed to load`〕と言って止まります）
- 手元でも、CloudFront → API Gateway → Lambda を通ります（CloudFront の名前は、公開の DNS が `127.0.0.1` を返すことに頼っています）
- 権限（IAM）は、手元でも確かめます。サーバの Lambda の役割に SNS への送信、仕事の Lambda の役割に S3 への書き込みの権限が無いと、本物の AWS と同じ名前で断られます（SNS は `AuthorizationError`〔403〕、S3 は `AccessDenied`。それぞれの Lambda のログに出ます）。Terraform と `aws` のコマンド（にせの認証情報）は、権限で止められません
- Terraform の状態は、Floci の S3（バケット `terraform-state`）に置くので、Floci を空にすると、状態も一緒に消えます
- 手元と本物で、わざと違えているのは 2 つだけです。EC2 の見本（`infra/ec2.tf`。手元の道具のコンテナだけが `TF_VAR_ec2_example=true` を持ち、本物の既定では作らない）と、`apps/server/src/lambda/server.ts` が、Lambda の環境変数 `AWS_ENDPOINT_URL`（Floci だけが入れる）の有無で、DB への TLS（手元は使わず、本物は使って証明書を検証する）と、自分の URL（手元は `http://<CloudFront の名前>:4566`、本物は `https://<CloudFront の名前>`）を決めることです
- EC2 の見本の中身は Docker のコンテナで、`http://127.0.0.1:2203` で開きます（`public_ip` は `127.0.0.1` になるので、出力の値はそのまま使えません）。Floci を止めても、載せたもの・DB の中身・状態は残りますが、EC2 の見本だけは、Floci を起こし直すと止まったままで、Terraform は気づきません（`plan` の差分は 0 のまま）。戻すときは `pnpm tf:local apply -replace='aws_instance.example[0]' -auto-approve` を流します（開けるまで 20 秒ほど。EC2 の見本だけが落ちていると、`pnpm e2e:aws` は 70 秒ほど待ってから落ちます）
- 黙って通るところがあります。SNS への送信は、受け取り手（購読）が無くても成功します（気づけるのは `pnpm e2e:aws`）。CloudFront の `redirect-to-https` は、手元では http のまま応えます
- Floci は 4566 番・7001〜7099 番・2200〜2203 番・4500 番（画面）を使い、ECR のリポジトリを作ると 5100 番も使うので、ほかのプロジェクトの Floci や LocalStack と同時には起こせません（ECR の登録所のコンテナは、リポジトリを消しても、Floci を止めても動いたままで、`pnpm destroy:aws:local` で消えます）。どれも、この PC の中（`127.0.0.1`）からだけ届きます（Floci は Docker を操作できるので、同じネットワークのほかの機器には開けません）
- 同じ値が 2 か所にあるものがあります。状態のバケット名（`terraform-state`）・4566 番・名前空間（Docker のリソースに付く印。プロジェクトの名前）は、`compose.aws.yaml` と `tools/aws-local.mjs` に、EC2 の見本の 2203 番は、`compose.aws.yaml` と `e2e/aws/ec2-example.spec.ts` にあります。変えるときは、両方を直します
- 片付けは `pnpm destroy:aws:local` です。`docker compose -f compose.aws.yaml down -v` だけでは、道具のコンテナのボリューム 2 つ・RDS のボリューム・EC2 の見本のコンテナ・Floci が作ったネットワークの 5 つ（ECR を使ったあとは、ECR の登録所のコンテナとボリュームも）が残ります。Floci だけを止めるなら `docker compose -f compose.aws.yaml down` で（載せたものは残ります）、`pnpm dev` か `pnpm deploy:aws:local` で起こし直せます（`pnpm deploy:aws:local` なら 20 秒ほどです）
- Floci の画面（Web コンソール）で、作ったもの（Lambda・SQS・SNS・S3・RDS・EC2・CloudFront など）の一覧が見えます。`http://localhost:4566/_floci/ui` を 1 回開くと、画面のコンテナ（`floci/floci-ui`。133MB ほど。無ければ、はじめて開くときに取ります）が起き、`http://localhost:4500` で開けます。開くときだけ、フォントを取りに `fonts.googleapis.com` と `fonts.gstatic.com` にもつながります。認証は無く、作る・消す・直すもできてしまい、Terraform の状態と食い違うので、見るためだけに使い、変えるときは `infra/` を直します（Floci を止めると、一緒に消えます）
- 作ったものの名前は、`pnpm tf:local output`（`domain`・`jobs_topic_arn`・`notes_bucket`・`server_log_group`・`server_secret`）で見つけます。控えを置くバケット（`notes_bucket`）の中は `pnpm aws:local s3 ls --recursive s3://<バケットの名前>` で見ます（メモを作ると、`notes/<id>.json` が入ります）
- 動かないときは、`docker compose -f compose.aws.yaml logs floci` を見ます。Lambda のログは `pnpm aws:local logs tail <ログのグループ> --since 10m` で読めます（サーバは `/aws/lambda/<アプリの名前>-server`、仕事を動かす Lambda は `/aws/lambda/<アプリの名前>-jobs`。一覧は `pnpm aws:local logs describe-log-groups`。どちらも、うまくいっているときは何も出しません）
- 手元で確かめられるのは、定義が通ることと、動くことまでです。料金と、本物の CloudFront・RDS の動きは、本物の AWS で確かめます（Lambda と EC2 の見本は、arm64 のものを動かします）

**本番に公開する**: この定義は、手元の Floci でだけ確かめていて、本物の AWS には、まだ 1 回も出していません（はじめの 1 回の用意のテンプレート `infra/bootstrap.yaml` と、GitHub のワークフロー `.github/workflows/deploy.yml` も同じです）。はじめて出すときは、`terraform plan` が見せる差分を読んでから進めてください。流れは、「はじめの 1 回（用意）」→「`main` にマージすると公開される」で、PC から手で流すこともできます（「手で流すとき」）。

**はじめの 1 回（用意）**: 自分の AWS で、1 回だけ流すものがあります。`infra/bootstrap.yaml`（CloudFormation のテンプレート 1 ファイル）が、次の 3 つを作ります。AWS の認証情報が要るので、持ち主がする作業です（AI には頼めません）。

- Terraform の状態を置く S3 のバケット: 版の管理・暗号化・公開の禁止をそろえます。スタックを消しても、バケット（状態）は消えません
- GitHub の OIDC の入口: GitHub Actions が、鍵を置かずに AWS に入るための入口です。1 つの AWS アカウントに 1 つしか作れません。もうあるときは、`CreateOidcProvider=false` を付けて流します（あるかは `aws iam list-open-id-connect-providers` で見られます）
- 公開用の役割: このリポジトリの `main` の GitHub Actions だけが引き受けられます（ほかのブランチ・pull request・ほかのリポジトリは、引き受けられません）

1. 用意するものは、AWS のアカウントと、手元の認証情報（`aws configure` か環境変数 `AWS_PROFILE`）と、`aws` コマンド（[入れ方](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html)）です。手元の `pnpm aws:local` は、にせの認証情報で Floci にしかつながらないので、ここでは使えません
2. 次を流します。`<owner>/<repo>` は GitHub のリポジトリです（GitHub に出ている大文字と小文字のとおりに書きます）。`--region` は公開先のリージョンです

   ```bash
   aws cloudformation deploy \
     --template-file infra/bootstrap.yaml \
     --stack-name my-app-github-deploy \
     --capabilities CAPABILITY_IAM \
     --region ap-northeast-1 \
     --parameter-overrides GitHubRepository=<owner>/<repo>
   ```

   AWS の画面から流すときは、CloudFormation の「スタックの作成」で `infra/bootstrap.yaml` を選び、スタック名と `GitHubRepository` を入れ、「IAM リソースを作成することを承認します」にチェックを付けて作ります

3. 出た 3 つの値を読みます（画面なら、スタックの「出力」タブ）

   ```bash
   aws cloudformation describe-stacks --stack-name my-app-github-deploy --region ap-northeast-1 --query 'Stacks[0].Outputs' --output table
   ```

4. GitHub のリポジトリの **Settings** → **Secrets and variables** → **Actions** に、次を登録します
   - **Variables**: `RoleArn` の値を `AWS_ROLE_ARN`、`StateBucket` の値を `TF_STATE_BUCKET`、`Region` の値を `AWS_REGION` として
   - **Secrets**: `BETTER_AUTH_SECRET`（`.env.aws` の `TF_VAR_better_auth_secret` の値。別の値にすると、ログインしている人が全員外れます）。`pnpm deploy:ready` が、入れるコマンドを 1 行で出します

役割には `AdministratorAccess`（広い権限）を付けています。本物で確かめられていないので、権限が足りなくて最初の公開が止まるのを避けるためです。使えるのは、このリポジトリの `main` の GitHub Actions だけです（役割の信頼の条件が、`repo:<owner>/<repo>:ref:refs/heads/main` に限られています）。あとで絞るときは、`terraform plan` が出す操作（IAM・VPC・RDS・Lambda・API Gateway・CloudFront・SNS・SQS・S3・Secrets Manager・CloudWatch Logs と、状態のバケット）を洗い出して、そのぶんだけを許すポリシーに、`infra/bootstrap.yaml` の `ManagedPolicyArns` を差し替えます。流したスタックが失敗して止まったときは、スタックを消して（`aws cloudformation delete-stack`）から、もう一度流します。状態のバケットは、スタックを消しても残ります。

**`main` にマージすると公開される**: `.github/workflows/deploy.yml` が、`main` に入ったときと、Actions の「Deploy to AWS」の **Run workflow** を押したときに、CI（`.github/workflows/ci.yml`）を流し、通ったときだけ `pnpm deploy:aws` を流します。`pnpm deploy:aws` は、画面とサーバのビルド → `terraform plan`（差分を出す）→ `terraform apply`（その計画を当てる。GitHub では確かめを聞きません）→ `/api/health` が返るかの確認、の順に進み、公開した URL を、実行の要約に出します。AWS には、鍵を GitHub に置かず、OIDC で入ります（`aws-actions/configure-aws-credentials`）。開発中の push や pull request では、何も流れません（GitHub Actions の無料の枠を使わないため）。値が登録されていないあいだは、CI だけを流して、公開のジョブを飛ばします（`ready` のジョブ。飛ばしたことは、その実行の要約に出ます）。

登録する値は、次のとおりです。

- **Variables**: `AWS_ROLE_ARN`・`AWS_REGION`・`TF_STATE_BUCKET`（上の用意で出た 3 つ）。この 3 つと、次の `BETTER_AUTH_SECRET` が揃うまで、公開は飛ばされます
- **Secrets**: `BETTER_AUTH_SECRET`
- 任意の **Secrets**: `AUTH_GOOGLE_CLIENT_ID`・`AUTH_GOOGLE_CLIENT_SECRET`・`AUTH_GITHUB_CLIENT_ID`・`AUTH_GITHUB_CLIENT_SECRET`（Google や GitHub でログインするとき。GitHub の Secrets は、`GITHUB_` で始まる名前を登録できないので、`AUTH_` を頭に付けています）

人がすることの済みとまだは、`pnpm deploy:ready` で見られます（上の Variables 3 つと `BETTER_AUTH_SECRET` を、名前だけ見ます。値は読みません）。**はじめての公開は、先に「手で流すとき」で 1 回流して、差分を読むことをお勧めします。** Variables を登録する前に流してください（登録すると、次に `main` に入った時点で、自動で公開が始まります）。

**手で流すとき**: PC から流すこともできます。用意するものは、AWS の手元の認証情報（`aws configure` か環境変数 `AWS_PROFILE`）と、ホストの `terraform`（[入れ方](https://developer.hashicorp.com/terraform/install)）と、上の用意で作った状態のバケットです。

1. リポジトリの一番上の `.env.aws` に、`TF_VAR_better_auth_secret`（作るときに自動で入っていて、git には入りません）・`TF_STATE_BUCKET`（状態のバケットの名前）・`AWS_REGION`（公開するリージョン。例: `ap-northeast-1`）を書きます。リージョンを書くのは、Terraform の状態の置き場が、リージョンを環境変数から取るためです（意図しないリージョンに出さないためでもあります）。Google や GitHub でログインするなら、`TF_VAR_google_client_id` と `TF_VAR_google_client_secret`、`TF_VAR_github_client_id` と `TF_VAR_github_client_secret` も足します。環境変数に入れてもかまいません（`.env.aws` が無くても、この 3 つが環境変数にあれば進みます）
2. `pnpm deploy:aws` を流します。画面とサーバのビルド → `terraform init` → `terraform plan`（差分が出ます）→ 当てる前の確かめ（`y/N`）→ `terraform apply` → `/api/health` が返るかの確認、の順に進みます。聞かずに当てるには `--yes` を付けます（AI など、端末の無い所では、付けないと、差分を出したところで止まります）。終わりに `公開できました: https://….cloudfront.net` と出ます。動いていなければ、`公開は済みましたが、動いていません` と出て、終了コード 1 で終わります。ここまで済むと、ログインできるようになります
3. Google や GitHub でログインするなら、それぞれの callback URL を `<その URL>/api/auth/callback/google`・`<その URL>/api/auth/callback/github` にします

本番で知っておくこと:

- **費用がかかります。** RDS は、動かしているあいだずっと料金がかかります（インスタンスと保存領域の分）。Secrets Manager の秘密にも、月ごとの料金がかかります。Lambda・API Gateway・CloudFront は、使った分です。API Gateway（HTTP API）は、リクエストの数に応じた料金がかかります（[料金のページ](https://aws.amazon.com/api-gateway/pricing/)）。金額は AWS の料金のページで確かめてください。使わないときは、片付けます
- 片付け: 下の「本物の DB を消すとき・作り直すとき」のとおりです（DB に削除保護が付いているので、先に外します）
- Terraform の状態には、`TF_VAR_better_auth_secret` や DB のパスワードも入ります。状態を置くバケットは、用意のテンプレート（`infra/bootstrap.yaml`）が、暗号化して、公開を禁じています。アクセスできる人は、AWS の IAM で絞ってください
- Lambda に渡すのは、`infra/server.tf` の `server_environment` にある値のうち、値のあるものだけです。`NODE_ENV` は渡していないので、better-auth のログインの試行の回数の制限（`NODE_ENV` が `production` のときだけ効きます）は、このままでは効きません。`server_environment` に `NODE_ENV = "production"` を足すと効きますが、CloudFront と API Gateway を通った `X-Forwarded-For` が複数の値になると、better-auth は信頼せず、数えが全員で 1 つになります
- API Gateway の URL は、CloudFront を通さずに直接呼ばれても応えます
- ログは CloudWatch Logs に入り、30 日で消えます（`infra/server.tf` の `retention_in_days`）
- 自分のドメインで出すときは、`infra/cdn.tf` の CloudFront に、ドメイン名と証明書を足し、`infra/database.tf` の秘密の `domain` をそのドメインにします（Lambda は、起動のときに、ここから自分の URL を組み立てます）

**サーバの秘密の置き場**: DB の接続情報と、アプリの URL（`domain`）は、Secrets Manager の秘密（`infra/database.tf`）に入り、サーバが起動のときに読みます。`BETTER_AUTH_SECRET` と、Google・GitHub でのログインの秘密（`TF_VAR_google_client_id` など。値のあるものだけ）は、Lambda の環境変数に入ります（`infra/server.tf` の `server_environment`）。AWS が保存のときに暗号化しますが、Lambda の設定を読める権限を持つ人には、値が見えます。Terraform の状態のファイルにも入ります。値を変えて公開し直すと（GitHub の Secrets を変えたときは、Actions の **Run workflow** を押します。PC からなら、`.env.aws` を直して `pnpm deploy:aws`）、その公開で、サーバの Lambda の設定が更新されて、新しい値に切りかわります。

**AWS での DB**: RDS の PostgreSQL です（`infra/database.tf` で、サーバと一緒に作ります）。接続の情報（ホスト・利用者・パスワード）は Secrets Manager の秘密に入り、Lambda が起動のときに読みます。Lambda に渡すのは秘密の場所（`SERVER_SECRET_ARN`）だけなので、`.env.aws` に DB の接続文字列は要りません。

- migration は、Lambda が起動のときに当てます（`apps/api/migrations/` をサーバと一緒に束ねます）。何台かが同時に起きても、PostgreSQL のロック（advisory lock）で 1 台ずつ当てるので、壊れません
- 表を変えたら、`pnpm db:generate` → 中身を読んでコミット → 手元は次の `pnpm dev`（手元の RDS に当たります）→ `main` に入れる（PC から流すなら `pnpm deploy:aws`）の順です。本物の RDS には、新しい Lambda が最初に動くときに当たります。そのとき古い Lambda がまだ動いていることがあるので、列を消す・名前を変える変更は、2 回に分けて公開します
- Lambda は、動いている入れ物 1 つにつき、DB への接続を 2 本まで持ちます（1 本は、migration の排他に使います）。同時に動く Lambda の数 × 2 が、インスタンスの大きさで決まる DB の接続の上限を超えないようにします
- 本物の DB への接続は TLS で、証明書を検証します。Node.js 20 以降の Lambda は、環境変数 `NODE_EXTRA_CA_CERTS=/var/runtime/ca-cert.pem` を入れないと、RDS の証明書（Amazon のもの）を読まないので、`infra/server.tf` で入れています。手元の Floci では、TLS を使いません

**DB の置き方（RDS）**: DB は、インターネットから届く置き方にしています（公開のサブネットに置き、`publicly_accessible` で、5432 番を全体に開けています）。Lambda を VPC に入れると、Google や GitHub でのログインのような外向きの通信に NAT（動かしているあいだずっと料金がかかる）が要るので、それを作らずに済ませるための選び方です。

- 守りは、本物の DB への接続を TLS に限り、Lambda が証明書を検証することと、パスワードが Terraform の作る 30 文字のでたらめな値で、Secrets Manager の秘密と状態にしか無いことです。ただ、ポートが開いているので、閉じた置き方よりは、パスワードの総当たりに向き合います
- 閉じた置き方にするときは、`infra/` で、DB を外から届かないサブネットに置き、`publicly_accessible` と 5432 番の許可を外し、Lambda を同じ VPC に入れます。そのうえで、Lambda から外（Secrets Manager・Google・GitHub）へ出る道（NAT か、VPC エンドポイント）が要ります

**本物の DB を消すとき・作り直すとき**: RDS には、まちがって消さないための削除保護（`infra/database.tf` の `deletion_protection = true`）が付いています。`main` に入れると自動で当たるので、DB を作り直す計画（たとえば `engine_version` を変えたとき）が出ても、保護があるあいだは `terraform apply` が止まって、DB は残ります。手元の Floci も、同じ `.tf` なので、同じ動きです。消したいとき・作り直したいときは、次の順に進めます。**データは戻りません。** 先に、スナップショットを取るか、中身を書き出しておきます。

1. `infra/database.tf` の `deletion_protection` を `false` にして、`main` に入れます（公開で、保護が外れます）
2. `.env.aws` の値を環境に出して（`set -a; . ./.env.aws; set +a`）、消すなら `terraform -chdir=infra destroy`、作り直すなら `terraform -chdir=infra apply -replace=aws_db_instance.main` を流します（どちらも確認が出ます。`pnpm deploy:aws` で `init` を済ませた PC の場合です。ほかの PC では、先に `terraform -chdir=infra init -backend-config=bucket=$TF_STATE_BUCKET` を流します）
3. 終わったら、`deletion_protection` を `true` に戻して、`main` に入れます

`false` のあいだに、DB を作り直す計画が `main` に入ると、そのまま当たります。外すのは、2 のあいだだけにします。消すと、DB の最後のスナップショット（`<アプリの名前>-final`）が残り、消すまで保存の料金がかかります。名前が決まっているので、もう一度消すときは、前のスナップショットを先に消してください（同じ名前があると、消すところで止まる見込みです）。手元の Floci では、`false` にしたあと、`pnpm tf:local destroy -auto-approve` で、同じ順に試せます。`pnpm destroy:aws:local` は、Terraform を通さず、Docker の中身ごと消すので、保護に関わらず通ります。

**確かめていないこと**: 本物の AWS への公開そのもの（上の「本番に公開する」）。GitHub の上でワークフローを流したこと（`ready` の判定・OIDC で役割を引き受けること・`configure-aws-credentials` と `setup-terraform` の入力・Variables と Secrets の渡し方・実行の要約）。`infra/bootstrap.yaml` は、手元の Floci で、スタックの作成・変更なしの再実行・削除（バケットが残ること）と、作られるバケットと役割（信頼の条件・`AdministratorAccess`・暗号化・版の管理・公開の禁止）までを確かめました。ただ、Floci は OIDC の入口（`AWS::IAM::OIDCProvider`）を作らず（スタックは通りますが、入口は作られません）、`validate-template` も YAML の構文しか見ないので、次は確かめていません（本物の AWS でしか確かめられません）: 入口が作られて、役割の信頼の条件がそれを指せること・`ThumbprintList` を省いてよいこと・もうあるときに `CreateOidcProvider=true` で流すと失敗して、`false` で通ること・テンプレートの検査（リソースの種類・必須の項目）・役割に `AdministratorAccess` で足りること・1 時間の認証情報で最初の `apply` が終わること。`deletion_protection` は、手元の Floci で、削除の拒否・外して消す・作り直しを確かめましたが、本物の RDS での動き（最後のスナップショットとの組み合わせを含む）は確かめていません。本物の AWS で、ログを書く権限が無いときの Lambda の動き・`NODE_ENV = "production"` を足したときの回数の制限と `X-Forwarded-For`。同じ名前の最後のスナップショットがあるときに、片付けが止まるか（手元の Floci は最後のスナップショットを作らないので、手元でも本物でも）。手元の CloudFront のキャッシュの動き。手元の権限（IAM）は、上の S3 と SNS の 2 つのほかの権限や条件の組み合わせ。Apple Silicon の Mac と Docker Desktop のほか（Intel の Mac・Windows・Linux）。初めての PC で Docker のイメージを取る時間（確かめた PC には、Floci の画面のものも含めて、イメージがあったため。初回の `pnpm dev` も同じです）。手元の AWS が無い状態で、`pnpm dev` と `pnpm db:studio` のように 2 つのコマンドを同時に流したとき（どちらも用意を始めて、片方が Terraform の鍵で止まる見込みです）。
