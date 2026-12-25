import { globSync } from 'node:fs'
import { bundle } from './build.mjs'

await bundle({
  target: 'aws',
  entry: ['src/lambda.ts', ...globSync('src/functions/*.ts')],
  external: ['@aws-sdk/client-s3', '@aws-sdk/client-secrets-manager', '@aws-sdk/client-sns'],
  assets: { '../api/migrations': 'migrations' },
})
