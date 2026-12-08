import { bundle } from './build.mjs'

await bundle({
  target: 'node',
  entry: 'src/node.ts',
  assets: { '../api/migrations': 'migrations' },
})
