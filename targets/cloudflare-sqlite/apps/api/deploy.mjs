import process from 'node:process'
import { run } from '../../tools/run.mjs'
import config from './cloudflare.config.ts'

const D1_NAME = config({ mode: 'production' }).worker.env.DB.name

const databases = JSON.parse(
  run('cf', ['d1', 'list', '--name', D1_NAME, '--fields', 'uuid', 'name'], { capture: true }),
)
const { uuid } =
  databases.find(({ name }) => name === D1_NAME) ??
  JSON.parse(run('cf', ['d1', 'create', '--name', D1_NAME], { capture: true }))

run('cf', [
  'd1',
  'migrations',
  'apply',
  uuid,
  '--dir',
  'migrations',
  '--pattern',
  'migrations/*/migration.sql',
])
run('cf', ['deploy', ...process.argv.slice(2)])
