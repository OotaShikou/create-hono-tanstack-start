## AWS

- **The AWS entry file is `apps/server/src/lambda.ts` (Lambda).** Do not write Lambda-only types or APIs anywhere except `lambda.ts`. At startup it reads the database secret, applies migrations, and then returns `createServer(db)` from `app.ts` in the Lambda form.
- **Do not use the AWS module (`hono/aws-lambda`).** It moved out of `hono` in Hono 5, so `hono/aws-lambda` does not exist. Use `@hono/aws-lambda`.
- **The AWS definition is `apps/server/cdk.ts` (AWS CDK).** The environment variables passed to the Lambda are only the names in `ENVIRONMENT_NAMES` that have a value.
- **The secrets are in `.env.aws` (production) and `.env.aws.local` (Floci) at the top of the repository.** They are different files from the `.env` that `pnpm dev` reads.
- **Run `pnpm deploy:aws`, which touches real AWS, only when a person asks.** Do your checks with the local Floci (`pnpm deploy:aws:local`; it needs Docker).
