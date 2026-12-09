import { spawnSync } from 'node:child_process'

const maestro = spawnSync('maestro', ['test', 'apps/mobile/.maestro'], { stdio: 'inherit' })

if (maestro.error?.code === 'ENOENT') {
  console.error(
    'Maestro が入っていません。入れ方: https://docs.maestro.dev/getting-started/installing-maestro',
  )
  process.exit(1)
}

process.exit(maestro.status ?? 1)
