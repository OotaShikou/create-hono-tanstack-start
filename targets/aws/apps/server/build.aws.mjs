import { globSync, renameSync } from 'node:fs'
import { basename } from 'node:path'
import { bundle } from './build.mjs'

const SERVER = 'lambda/server'

await bundle({
  target: 'aws',
  entry: globSync('src/lambda/*.ts').map((file) => ({
    in: file,
    out: `lambda/${basename(file, '.ts')}/index`,
  })),
  external: ['@aws-sdk/client-s3', '@aws-sdk/client-secrets-manager', '@aws-sdk/client-sns'],
  assets: { '../api/migrations': `${SERVER}/migrations` },
})

renameSync('dist/aws/client', `dist/aws/${SERVER}/client`)
