import { readdirSync } from 'node:fs'
import { bundle } from './build.mjs'

const FUNCTIONS = 'src/functions'

await bundle({
  target: 'aws',
  entry: ['src/lambda.ts', ...readdirSync(FUNCTIONS).map((name) => `${FUNCTIONS}/${name}`)],
  external: ['@aws-sdk/client-s3', '@aws-sdk/client-secrets-manager', '@aws-sdk/client-sns'],
  assets: { '../api/migrations': 'migrations' },
})
