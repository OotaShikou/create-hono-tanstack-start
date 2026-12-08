## AWS

- **AWS の入口は `apps/server/src/lambda.ts`（Lambda）。** Lambda だけの型や API は `lambda.ts` 以外に書かない。起動のときに DB の秘密を読み、migration を当ててから、`app.ts` の `createServer(db)` を Lambda の形で返す。
- **AWS の部品（`hono/aws-lambda`）は使わない。** Hono 5 で `hono` の外に出たため、`hono/aws-lambda` は無い。使うのは `@hono/aws-lambda`。
- **AWS の定義は `apps/server/cdk.ts`（AWS CDK）。** Lambda に渡す環境変数は、`ENVIRONMENT_NAMES` の名前のうち値のあるものだけ。
- **秘密の値は、一番上の `.env.aws`（本番）と `.env.aws.local`（Floci）。** `pnpm dev` が読む `.env` とは別のファイル。
- **本物の AWS に触る `pnpm deploy:aws` は、人に頼まれたときだけ流す。** 確かめは、手元の Floci（`pnpm deploy:aws:local`。Docker が要る）でする。
