### Deploy to AWS

On AWS, CloudFront sits in front of a server that combines the web app and the API (a single Lambda, exposed through a Function URL), and the database is RDS PostgreSQL. The infrastructure is created with [AWS CDK](https://docs.aws.amazon.com/cdk/) and defined in `apps/server/cdk.ts`. Deploying takes a single command: `pnpm deploy:aws:local` to try it locally, or `pnpm deploy:aws` for production.

What it creates: a VPC (public subnets only; no NAT is created), RDS PostgreSQL 18 (`db.t4g.micro`, 20 GB), a Secrets Manager secret (the database password), Lambda, and CloudFront. The database is created together with everything else, so you do not need to set one up separately.

**Try it locally (Floci)**: Day-to-day development uses `pnpm dev`; use Floci when you want to check locally how the app looks once it is deployed to AWS. [Floci](https://floci.io/floci/) is a tool that runs a stand-in for AWS on your machine (it is free and needs no sign-up). You can deploy the same definition as production to your machine as it is. All you need is Docker (such as Docker Desktop).

1. Run `pnpm deploy:aws:local`. It starts Floci, then builds the web app and the server, then deploys
2. At the end it prints `Deployed: http://….lambda-url.us-east-1.localhost:4566`. Open that URL in a browser, and on the sign-in screen use the "New here? Create an account" link to create an account with an email address and a password and sign in (you press the buttons in the same order as in "Run locally" above)

Things to know when trying it locally:

- The first run pulls Floci and the Lambda and PostgreSQL Docker images (about 1.1 GB in total), so it takes a few minutes depending on your connection. From the second run on, it finishes in about 30 seconds (about 10 seconds if nothing changed). The Floci version is pinned to 2.6.0 in `compose.aws.yaml`. The Lambda runtime is the `runtime` in `apps/server/cdk.ts` (`nodejs26.x`); whether Floci 2.6.0 can run this runtime is not verified
- The secrets used when trying it with Floci go in `.env.aws.local` at the top of the repository (it is created if missing; it is not tracked by git; it is a different file from the `.env` that `pnpm dev` reads)
- **Locally, requests do not go through CloudFront.** This is because CloudFront in Floci 2.6.0 cannot use a Lambda Function URL as an origin (the CloudFront distribution is still created). The URL it prints is the Lambda URL, so you cannot check CloudFront caching or the `/assets/*` behavior locally
- Use a browser that resolves `*.localhost` to your own computer (such as Chrome)
- What you deployed and the database contents remain even after you stop Floci (they are stored in a Docker volume)
- Floci uses ports 4566 and 7001-7099, so you cannot run it at the same time as the Floci or LocalStack of another project. Both are reachable only from this computer (`127.0.0.1`), because Floci can control Docker and must not be opened to other devices on the same network
- The database connection uses TLS (with certificate verification) locally too. The certificate is Floci's, shipped with the Lambda. A connection with a real RDS certificate (Amazon's) cannot be checked locally
- If it does not work, look at `docker compose -f compose.aws.yaml logs floci`. The output of the Lambda and the database appears there too
- Locally you can only check that the definition deploys and that the app runs. Permissions, cost, and the real CloudFront are checked on real AWS

Local cleanup:

- Stop Floci (what you deployed and the database contents remain): `docker compose -f compose.aws.yaml down`
- Delete what you deployed: `pnpm destroy:aws:local` (Floci removes the Lambda and database containers)
- Reset everything, including Floci: after `pnpm destroy:aws:local`, run `docker rm -f floci-aws-ecr-registry` (a helper container that Floci starts), then `docker compose -f compose.aws.yaml down -v`, in that order. The Docker volumes that Floci created (names that start with `floci-aws-`; they belong to the database container and the helper container) remain, so check `docker volume ls` and delete the ones you do not need with `docker volume rm <name>`

**Deploy to production**: You need an AWS account and local credentials (`aws configure`, or the environment variables `AWS_PROFILE` and `AWS_REGION`).

1. Check that `.env.aws` at the top of the repository contains `BETTER_AUTH_SECRET` (it is added automatically when the project is created, and it is not tracked by git). To sign in with Google or GitHub, also add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, and `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`
2. Run `pnpm deploy:aws`. It builds the web app and the server, runs `cdk bootstrap` (it actually creates resources only the first time; after that, it finishes with nothing to change), and then deploys
3. On the first deploy, the CloudFront URL is not known until the deploy is done, so the command appends it to `BETTER_AUTH_URL` in `.env.aws` automatically and deploys again. At the end it prints `Deployed: https://….cloudfront.net`. After this, sign-in works
4. To sign in with Google or GitHub, set each callback URL to `<that URL>/api/auth/callback/google` and `<that URL>/api/auth/callback/github`

Things to know in production:

- **It costs money.** RDS is billed the whole time it runs (for the instance and the storage). A Secrets Manager secret also has a monthly charge. Lambda and CloudFront are billed by what you use. Check the amounts on the AWS pricing pages. Clean up when you are not using it
- Cleanup: run `pnpm --filter @app/server run build:aws`, then `pnpm --filter @app/server exec cdk destroy` (it asks for confirmation). A final snapshot of the database remains (you are billed for its storage until you delete it). Delete it in the AWS console if you do not need it
- To see what would be created without deploying, run `pnpm --filter @app/server run build:aws` and then `pnpm --filter @app/server exec cdk synth` (no credentials needed)
- The values in `.env.aws` become the Lambda's environment variables. They also go into the CloudFormation template (`apps/server/cdk.out/`) as they are, so `cdk.out/` is not committed to git. The database password goes into neither the environment variables nor the template
- Only the names listed in `ENVIRONMENT_NAMES` in `apps/server/cdk.ts` that have a value are passed to the Lambda. `NODE_ENV` is not passed, so the better-auth sign-in attempt rate limit (which takes effect only when `NODE_ENV` is `production`) does not take effect as is. Adding `NODE_ENV: 'production'` to `environment` in `apps/server/cdk.ts` turns it on. Even with it on, if `X-Forwarded-For` has several values after passing through CloudFront and the Function URL, better-auth does not trust it, and the count is not per user but one count shared by everyone. Neither is verified on real AWS
- The Function URL responds even when it is called directly, without going through CloudFront
- Logs go to CloudWatch Logs and stay until you delete them
- To serve on your own domain, add the domain name and a certificate to CloudFront in `apps/server/cdk.ts`, and set `BETTER_AUTH_URL` in `.env.aws` to that domain

**Database on AWS**: It is RDS PostgreSQL (created together with the server in `apps/server/cdk.ts`). The connection details (host, user, password) are stored in Secrets Manager, and the Lambda reads them at startup. Only the location of the secret (`DATABASE_SECRET_ARN`) is passed to the Lambda, so `.env.aws` does not need a database connection string.

- The Lambda applies migrations at startup (`apps/api/migrations/` is bundled together with the server). Even if several instances start at once, a PostgreSQL lock (advisory lock) makes them apply migrations one at a time, so nothing breaks
- When you change tables, run `pnpm db:generate`, read the result and commit it, then run `pnpm deploy:aws`. Migrations are applied when the new Lambda first runs. The old Lambda may still be running at that moment, so deploy changes that drop or rename a column in two separate deploys
- Each running Lambda execution environment holds up to 2 database connections (one is used for the migration lock). The database connection limit depends on the instance size. Make sure that the number of concurrent Lambdas times 2 does not exceed that limit
- The database connection uses TLS, and the certificate is verified. A Lambda on Node.js 20 and later does not load the RDS certificate (Amazon's) unless the environment variable `NODE_EXTRA_CA_CERTS=/var/runtime/ca-cert.pem` is set, so `apps/server/cdk.ts` sets it

**Database placement (RDS)**: The database is reachable from the internet (it is placed in a public subnet, and `PubliclyAccessible` opens port 5432 to any IPv4 address). This is a choice to avoid creating a NAT: if the Lambda were in a VPC, outbound traffic such as sign-in with Google or GitHub would need a NAT (billed the whole time it runs).

- The protections are: the database connection is limited to TLS and the Lambda verifies the certificate, and the password is a random 30-character value that CDK generates and that exists only in Secrets Manager. But because the port is open, it is more exposed to password brute-forcing than a closed placement would be
- When you deploy, `cdk` prints warnings about `SecurityGroupIngress` (which opens port 5432 to `0.0.0.0/0`) and `PubliclyAccessible`. They come from this placement, and they are expected
- To switch to a closed placement, in `apps/server/cdk.ts` place the database in a `PRIVATE_ISOLATED` subnet, remove `publiclyAccessible` and the port 5432 allow rule, and put the Lambda in the same VPC. You then need a path from the Lambda to the outside (Secrets Manager, Google, GitHub), either a NAT or VPC endpoints
