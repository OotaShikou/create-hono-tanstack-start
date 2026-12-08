import { bundle } from './build.mjs'

await bundle({
  target: 'aws',
  entry: 'src/lambda.ts',
  external: ['@aws-sdk/client-secrets-manager'],
  assets: { '../api/migrations': 'migrations' },
})
