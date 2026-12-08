import { bundle } from './build.mjs'

await bundle({
  target: 'node',
  entry: 'src/node.ts',
  external: ['@libsql/client'],
  assets: { '../api/migrations': 'migrations' },
})
