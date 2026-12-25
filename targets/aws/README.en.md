### Deploy to AWS

On AWS, API Gateway (an HTTP API) and CloudFront sit in front of a server that combines the web app and the API (a single Lambda), and the database is RDS PostgreSQL. The infrastructure is created with [Terraform](https://developer.hashicorp.com/terraform) and defined in `infra/`. When you create a note, a copy goes through SNS, SQS and a Lambda into S3 (a sample of an event flow). Deploying takes a single command: `pnpm deploy:aws:local` to try it locally, or `pnpm deploy:aws` for production.

What it creates: a VPC (public subnets only; no NAT is created), RDS PostgreSQL 18 (`db.t4g.micro`, 20 GB), a Secrets Manager secret (what the server reads at startup: the database connection details and the app's URL), two Lambdas (the server, and one that stores the copies), API Gateway, CloudFront, SNS, SQS (with a queue for failed messages) and S3. The EC2 sample is created only locally. The database is created together with everything else, so you do not need to set one up separately.

**Try it locally (Floci)**: Day-to-day development uses `pnpm dev`; use Floci when you want to check locally how the app looks once it is deployed to AWS. [Floci](https://floci.io/floci/) is a tool that runs a stand-in for AWS on your machine (it is free and needs no sign-up). You can put the same `infra/` as production onto your machine as it is. All you need is Docker (such as Docker Desktop); you do not install `terraform` or the `aws` command on your computer, and use the ones inside Docker (the aim is that an AI can build, change and check the infrastructure using only Docker on your machine).

1. Run `pnpm deploy:aws:local`. It starts Floci, then builds the web app and the server, then deploys with Terraform
2. At the end it prints `Deployed to the local AWS: http://….cloudfront.localhost.floci.io:4566`. Open that URL in a browser, and on the sign-in screen use the "New here? Create an account" link to create an account with an email address and a password and sign in (you press the buttons in the same order as in "Run locally" above)

Commands for local use:

- `pnpm tf:local <arguments>`: runs `terraform <arguments>` as it is, against the local Floci (`plan`, `apply`, `destroy`, `state list`, `output`, `fmt`, `validate` and so on)
- `pnpm aws:local <arguments>`: runs `aws <arguments>` as it is, against the local Floci (`sqs list-queues`, `logs tail <log group> --since 10m`, `s3 ls` and so on)
- `pnpm e2e:aws`: runs the end-to-end checks against what you deployed locally (the checks in `e2e/web`, plus checks for the event flow and the EC2 sample)
- `pnpm destroy:aws:local`: deletes everything local (Floci, the state, and the containers, volumes and networks that Floci started). The next `pnpm deploy:aws:local` starts from empty

**Having an AI build and change the infrastructure**: The local commands hold only the fake credentials and the address of Floci, so they cannot reach real AWS. As an example, add one SQS queue, look at it, and remove it.

1. Add a new `.tf` file to `infra/`. For example, write this in `infra/extra.tf`

   ```hcl
   resource "aws_sqs_queue" "extra" {
     name = "${local.name}-extra"
   }
   ```

2. Run `pnpm tf:local plan` (only the one thing you added is shown)
3. Run `pnpm tf:local apply -auto-approve` (without the flag it asks for confirmation, and it stops when there is no terminal, as when an AI runs it)
4. Run `pnpm aws:local sqs list-queues` and check that the queue you added is listed
5. Run `pnpm e2e:aws` (it checks that nothing else broke)
6. If you do not need it, delete `infra/extra.tf` and run `pnpm tf:local apply -auto-approve` again
7. Finally, run `pnpm tf:local plan -detailed-exitcode` (the exit code is 0 when there is no difference)

**When you add a Lambda**: add only two things, the entry file `apps/server/src/functions/<name>.ts` and a `.tf` file in `infra/` (the zip of that one file with `source_file`, a log group, a role, the function and the wiring) (the rules are in the AWS section of `docs/rules.md`; for an example, see `infra/events.tf` and `apps/server/src/functions/worker.ts`).

- Even without the permission to write logs (`logs:CreateLogStream` and `logs:PutLogEvents`), the local Floci creates the log group by itself, so you will not notice a missing one locally
- The zip of the server leaves out `functions/`, so adding a Lambda does not rebuild the server Lambda. Only `.ts` files directly under `functions/` become entry files (other files such as `.DS_Store` are not picked up), and the build passes even when `functions/` is empty or missing
- If you run `pnpm tf:local plan` before the build, right after you clone or after you add or change the code of a Lambda (`apps/server/src`), it stops with `Archive creation error` (`could not archive missing file`). Run `pnpm deploy:aws:local` first (or `pnpm --filter @app/server run build:aws` if you only want to build)
- If something breaks, you can reset to empty with `pnpm destroy:aws:local` and run `pnpm deploy:aws:local` again

**Removing the samples**: The sample event flow (note → SNS → SQS → Lambda → S3) and the EC2 sample can be removed if you do not use them. After you remove them, run `pnpm check`, then `pnpm deploy:aws:local` (it builds again and then deploys; `terraform` deletes what you removed), then `pnpm e2e:aws`. The two lists below were checked by removing exactly as written, and both passed (in either order).

When you remove the sample event flow (note → SNS → SQS → Lambda → S3) (`terraform` deletes 12 resources and changes 2 [the server Lambda and the policy of its role]; `pnpm e2e:aws` runs one test fewer):

1. Delete these files: `apps/server/src/notesEvents.ts`, `apps/server/src/functions/worker.ts`, `infra/events.tf` and `e2e/aws/notes-events.spec.ts`
2. In `apps/server/src/lambda.ts`: delete `import { Hono } from 'hono'` and `import { publishCreatedNote } from './notesEvents'`, and change the last statement to `export const handler = handle(createServer(db))`
3. In `infra/server.tf`: delete the `NOTES_TOPIC_ARN` line in `server_environment` and the `sns:Publish` statement in `aws_iam_policy_document.server`
4. In `infra/outputs.tf`: delete `notes_bucket`
5. Remove the dependencies that are no longer used, then run `pnpm install`: `@aws-sdk/client-s3`, `@aws-sdk/client-sns` and `@types/aws-lambda` in `apps/server/package.json`, and `@aws-sdk/client-s3` in `e2e/aws/package.json`
6. Do not touch `apps/server/build.aws.mjs` (it still works with the SDKs left in `external`, and a Lambda you add later that uses S3 or SNS can use them as they are)
7. Docs: in the AWS sections of this README and `docs/rules.md`, delete the sentences that mention the sample event flow (SNS, SQS, S3, `notesEvents.ts`, `worker.ts`, `notes_bucket`, `notes-worker`), such as the description of what is created, the description of `pnpm e2e:aws`, where the sample Lambda is, and the number of resources created from empty

When you remove the EC2 sample (`terraform` deletes 2 resources [the instance and the security group]; `pnpm e2e:aws` runs one test fewer; with both removed, 6 tests become 4):

1. Delete these files: `infra/ec2.tf`, `infra/ec2-user-data.sh` and `e2e/aws/ec2-example.spec.ts`
2. In `infra/variables.tf`: delete `variable "ec2_example"`
3. In `compose.aws.yaml`: delete the `TF_VAR_ec2_example: 'true'` line of `terraform`. The four `FLOCI_SERVICES_EC2_…` lines of `floci` (ports 2200-2203) can stay, and it still works (if you delete them, the next `pnpm deploy:aws:local` recreates Floci, and what you deployed remains)
4. Docs: in the AWS sections of this README and `docs/rules.md`, delete the sentences that mention the EC2 sample (`var.ec2_example`, port 2203, the first of the things that differ on purpose between local and production, and so on)

Things to know when trying it locally:

- How long things take: a `pnpm deploy:aws:local` from empty takes about 2 minutes when the images are already on your machine (it creates 37 resources), about 20 seconds when you change only code, and `pnpm e2e:aws` takes about 10 seconds. On a computer that has not used it before, it pulls the Docker images of Floci, Lambda, PostgreSQL, Terraform, the AWS CLI and so on (about 2 GB in total), so it takes a few minutes depending on your connection. An SQS queue takes about 25 seconds to create and about 40 seconds to delete (about 50 seconds for a queue that receives from SNS), RDS about 80 seconds, CloudFront about 30 seconds, and swapping the code of a Lambda about 6 seconds, so even if it looks stuck, wait
- The Floci version is pinned to 2.7.0 in `compose.aws.yaml`, and the Lambda runtime to `lambda_runtime` in `infra/locals.tf` (`nodejs26.x`)
- The secrets used locally go in `.env.aws.local` at the top of the repository, under the Terraform variable names (`TF_VAR_…`) as they are (not tracked by git; a different file from the `.env` that `pnpm dev` reads). If it is missing, `pnpm deploy:aws:local` creates it, so right after a clone run that first (if you run `pnpm tf:local` first, Docker Compose stops with `Failed to load` for `.env.aws.local`)
- Locally, requests go through CloudFront → API Gateway → Lambda too (the CloudFront name relies on a public DNS that returns `127.0.0.1`)
- Permissions (IAM) are checked locally too. A Lambda whose role lacks the permission to write to S3 or to send to SNS is refused under the same name as on real AWS (`AuthorizationError` (403) for SNS, `AccessDenied` for S3; both appear in the log of the Lambda). Terraform and the `aws` command (with fake credentials) are not stopped by permissions
- The Terraform state is kept in Floci's S3 (the bucket `terraform-state`), so if you reset Floci, the state goes with it
- Only two things differ on purpose between local and production: the EC2 sample (`infra/ec2.tf`; only the tool container for local use has `TF_VAR_ec2_example=true`, and production does not create it by default), and that `apps/server/src/lambda.ts` decides, by whether the Lambda environment variable `AWS_ENDPOINT_URL` exists (only Floci sets it), the database TLS (not used locally; used in production, with the certificate verified) and its own URL (`http://<CloudFront name>:4566` locally, `https://<CloudFront name>` in production)
- The EC2 sample is a Docker container inside, opened at `http://127.0.0.1:2203` (`public_ip` is `127.0.0.1`, so the output value cannot be used as it is). What you deployed, the database contents and the state remain after you stop Floci, but the EC2 sample stays stopped after you restart Floci, and Terraform does not notice (the `plan` difference stays 0). To bring it back, run `pnpm tf:local apply -replace='aws_instance.example[0]' -auto-approve` (it takes about 20 seconds before it opens; while only the EC2 sample is down, `pnpm e2e:aws` waits about 70 seconds and then fails)
- Some things pass silently. Sending to SNS succeeds even when nothing is subscribed (`pnpm e2e:aws` is how you notice). CloudFront's `redirect-to-https` answers over http as it is, locally
- Floci uses ports 4566, 7001-7099, 2200-2203 and 4500 (the screen), and 5100 once you create an ECR repository, so you cannot run it at the same time as the Floci or LocalStack of another project (the ECR registry container keeps running even after you delete the repository or stop Floci; `pnpm destroy:aws:local` removes it). All of them are reachable only from this computer (`127.0.0.1`) (Floci can control Docker, so they are not opened to other devices on the same network)
- Some values appear in two places: the state bucket name (`terraform-state`), port 4566 and the namespace (the label put on Docker resources; the project name) are in `compose.aws.yaml` and `tools/aws-local.mjs`, and port 2203 of the EC2 sample is in `compose.aws.yaml` and `e2e/aws/ec2-example.spec.ts`. When you change one, change both places
- Clean up with `pnpm destroy:aws:local`. `docker compose -f compose.aws.yaml down -v` alone leaves five things: the two volumes of the tool containers, the volume of RDS, the container of the EC2 sample and a network that Floci created (after you have used ECR, also the ECR registry container and its volume). To stop only Floci, use `docker compose -f compose.aws.yaml down` (what you deployed remains), and start it again in about 20 seconds with `pnpm deploy:aws:local`
- The Floci screen (the web console) shows a list of what you created (Lambda, SQS, SNS, S3, RDS, EC2, CloudFront and so on). Open `http://localhost:4566/_floci/ui` once, and a container for the screen (`floci/floci-ui`, about 133 MB; pulled the first time you open it if the image is not there) starts, and you can open it at `http://localhost:4500`. Only while you open it, it also connects to `fonts.googleapis.com` and `fonts.gstatic.com` for its fonts. There is no sign-in, and it can also create, delete and edit things, which then no longer match the Terraform state, so use it only to look, and change things in `infra/` (it goes away when you stop Floci)
- You can find the names of what was created with `pnpm tf:local output` (`domain`, `notes_bucket`, `server_log_group`). Look inside the bucket that holds the copies (`notes_bucket`) with `pnpm aws:local s3 ls --recursive s3://<bucket name>` (`notes/<id>.json` appears when you create a note)
- If it does not work, look at `docker compose -f compose.aws.yaml logs floci`. You can read a Lambda's log with `pnpm aws:local logs tail <log group> --since 10m` (the server's is `/aws/lambda/<app name>-server`, and that of the Lambda that keeps the copies is `/aws/lambda/<app name>-notes-worker`; list them with `pnpm aws:local logs describe-log-groups`; both print nothing while they are working fine)
- Locally you can only check that the definition deploys and that the app runs. Cost, and the behavior of the real CloudFront and RDS, are checked on real AWS (the Lambdas and the EC2 sample run arm64 images)

**Deploy to production**: This definition has been checked only on the local Floci; it has not yet been deployed to real AWS to check. The first time, read the plan that `terraform apply` shows before you go on. You need an AWS account, local credentials (`aws configure`, or the environment variable `AWS_PROFILE`), `terraform` on your computer ([how to install](https://developer.hashicorp.com/terraform/install)), and an S3 bucket to hold the Terraform state (you create it yourself, once, beforehand).

1. In `.env.aws` at the top of the repository, write `TF_VAR_better_auth_secret` (it is added automatically when the project is created, and it is not tracked by git), `TF_STATE_BUCKET` (the name of the S3 bucket that holds the state) and `AWS_REGION` (the region to deploy to, for example `ap-northeast-1`). The region is required because the place that holds the Terraform state takes the region from an environment variable (it also keeps you from deploying to a region you did not intend). To sign in with Google or GitHub, also add `TF_VAR_google_client_id` and `TF_VAR_google_client_secret`, and `TF_VAR_github_client_id` and `TF_VAR_github_client_secret`
2. Run `pnpm deploy:aws`. It builds the web app and the server, then runs `terraform init` and `terraform apply` (Terraform asks for confirmation). At the end it prints `Deployed: https://….cloudfront.net`. After this, sign-in works
3. To sign in with Google or GitHub, set each callback URL to `<that URL>/api/auth/callback/google` and `<that URL>/api/auth/callback/github`

Things to know in production:

- **It costs money.** RDS is billed the whole time it runs (for the instance and the storage). A Secrets Manager secret also has a monthly charge. Lambda, API Gateway and CloudFront are billed by what you use. API Gateway (an HTTP API) is billed according to the number of requests ([pricing page](https://aws.amazon.com/api-gateway/pricing/)). Check the amounts on the AWS pricing pages. Clean up when you are not using it
- Cleanup: put the values of `.env.aws` into your environment (`set -a; . ./.env.aws; set +a`), then run `terraform -chdir=infra destroy` (it asks for confirmation; this is for a computer that has already run the `init` of `pnpm deploy:aws`, and on another computer you first run `terraform -chdir=infra init -backend-config=bucket=$TF_STATE_BUCKET`). A final snapshot of the database (`<app name>-final`) remains, and you are billed for its storage until you delete it. The name is fixed, so when you create and delete it again, delete the previous snapshot first (with the same name, the delete is expected to stop partway)
- The Terraform state also holds `TF_VAR_better_auth_secret` and the database password. Encrypt the bucket that holds the state, and limit who can access it
- Only the values in `server_environment` in `infra/server.tf` that have a value are passed to the Lambda. `NODE_ENV` is not passed, so the better-auth sign-in attempt rate limit (which takes effect only when `NODE_ENV` is `production`) does not take effect as is. Adding `NODE_ENV = "production"` to `server_environment` turns it on, but if `X-Forwarded-For` has several values after passing through CloudFront and API Gateway, better-auth does not trust it, and everyone shares one count
- The API Gateway URL responds even when it is called directly, without going through CloudFront
- Logs go to CloudWatch Logs and are deleted after 30 days (`retention_in_days` in `infra/server.tf`)
- To serve on your own domain, add the domain name and a certificate to CloudFront in `infra/cdn.tf`, and set `domain` in the secret in `infra/database.tf` to that domain (the Lambda builds its own URL from it at startup)

**Where the server's secrets are kept**: The database connection details and the app's URL (`domain`) go into a Secrets Manager secret (`infra/database.tf`), which the server reads at startup. `BETTER_AUTH_SECRET` and the secrets for signing in with Google or GitHub (such as `TF_VAR_google_client_id`; only the ones that have a value) go into the Lambda environment variables (`server_environment` in `infra/server.tf`). AWS encrypts them at rest, but anyone who can read the Lambda settings can see the values. They also go into the Terraform state file. If you change a value and run `pnpm deploy:aws`, that deploy updates the settings of the server Lambda, and it switches to the new value.

**Database on AWS**: It is RDS PostgreSQL (created together with the server in `infra/database.tf`). The connection details (host, user, password) are stored in a Secrets Manager secret, and the Lambda reads them at startup. Only the location of the secret (`SERVER_SECRET_ARN`) is passed to the Lambda, so `.env.aws` does not need a database connection string.

- The Lambda applies migrations at startup (`apps/api/migrations/` is bundled together with the server). Even if several instances start at once, a PostgreSQL lock (advisory lock) makes them apply migrations one at a time, so nothing breaks
- When you change tables, run `pnpm db:generate`, read the result and commit it, then run `pnpm deploy:aws`. Migrations are applied when the new Lambda first runs. The old Lambda may still be running at that moment, so deploy changes that drop or rename a column in two separate deploys
- Each running Lambda execution environment holds up to 2 database connections (one is used for the migration lock). Make sure that the number of concurrent Lambdas times 2 does not exceed the database connection limit, which depends on the instance size
- The connection to the real database uses TLS, and the certificate is verified. A Lambda on Node.js 20 and later does not load the RDS certificate (Amazon's) unless the environment variable `NODE_EXTRA_CA_CERTS=/var/runtime/ca-cert.pem` is set, so `infra/server.tf` sets it. The local Floci does not use TLS

**Database placement (RDS)**: The database is reachable from the internet (it is placed in a public subnet, and `publicly_accessible` opens port 5432 to any IPv4 address). This is a choice to avoid creating a NAT: if the Lambda were in a VPC, outbound traffic such as sign-in with Google or GitHub would need a NAT (billed the whole time it runs).

- The protections are: the connection to the real database is limited to TLS and the Lambda verifies the certificate, and the password is a random 30-character value that Terraform generates and that exists only in the Secrets Manager secret and the state. But because the port is open, it is more exposed to password brute-forcing than a closed placement would be
- To switch to a closed placement, in `infra/` place the database in a subnet that cannot be reached from outside, remove `publicly_accessible` and the port 5432 allow rule, and put the Lambda in the same VPC. You then need a path from the Lambda to the outside (Secrets Manager, Google, GitHub), either a NAT or VPC endpoints

**Not verified**: Deploying to real AWS itself ("Deploy to production" above). On real AWS: how a Lambda behaves without the permission to write logs, and the rate limit and `X-Forwarded-For` after adding `NODE_ENV = "production"`. Whether cleanup stops when a final snapshot with the same name exists (the local Floci does not create a final snapshot, so neither locally nor on real AWS). The caching behavior of CloudFront locally. Local permissions (IAM) other than the S3 and SNS ones above, and their combinations of conditions. Anything other than an Apple Silicon Mac with Docker Desktop (an Intel Mac, Windows, Linux). The time a first-time computer takes to pull the Docker images (the images, including the one for the Floci screen, were already on the computer used to check this).
