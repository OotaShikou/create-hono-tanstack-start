import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { URL } from 'node:url'
import { die, run } from '../../tools/run.mjs'

const HYPERDRIVE_NAME = 'my-app'
const SECRETS_FLAG = '--secrets-file'

const readOrigin = () => {
  if (!process.env.DATABASE_URL)
    die(
      'DATABASE_URL が空です。apps/api/.env.deploy に、公開先の PostgreSQL の接続文字列を DATABASE_URL=<接続文字列> の形で書いてください',
    )
  try {
    return new URL(process.env.DATABASE_URL)
  } catch {
    return die(
      'DATABASE_URL の形が正しくありません。postgres://<利用者>:<パスワード>@<ホスト>/<DB の名前> の形で書いてください',
    )
  }
}

const hyperdriveId = ({ hostname, port, pathname, username, password }) => {
  const existing = JSON.parse(
    run('cf', ['hyperdrive', 'list', '--per-page', '100'], { capture: true }),
  ).find(({ name }) => name === HYPERDRIVE_NAME)
  if (existing) return existing.id
  const { id } = JSON.parse(
    run(
      'cf',
      [
        'hyperdrive',
        'create',
        '--name',
        HYPERDRIVE_NAME,
        '--origin-scheme',
        'postgres',
        '--origin-host',
        hostname,
        '--origin-port',
        port || '5432',
        '--origin-database',
        decodeURIComponent(pathname.slice(1)),
        '--origin-user',
        decodeURIComponent(username),
        '--origin-password',
        decodeURIComponent(password),
      ],
      { capture: true },
    ),
  )
  run('cf', ['hyperdrive', 'edit', id, '--caching-disabled'])
  return id
}

const withoutDatabaseUrl = (path) => {
  const dir = mkdtempSync(join(tmpdir(), 'secrets-'))
  process.on('exit', () => rmSync(dir, { recursive: true, force: true }))
  const copy = join(dir, 'secrets')
  const lines = readFileSync(path, 'utf8')
    .split('\n')
    .filter((line) => !/^\s*(export\s+)?DATABASE_URL\s*=/.test(line))
  writeFileSync(copy, lines.join('\n'), { mode: 0o600 })
  return copy
}

const origin = readOrigin()
const args = process.argv
  .slice(2)
  .flatMap((arg) =>
    arg.startsWith(`${SECRETS_FLAG}=`) ? [SECRETS_FLAG, arg.slice(SECRETS_FLAG.length + 1)] : [arg],
  )
const secretsAt = args.indexOf(SECRETS_FLAG)
if (secretsAt !== -1) args[secretsAt + 1] = withoutDatabaseUrl(args[secretsAt + 1])

run('drizzle-kit', ['migrate'])
run('cf', ['deploy', ...args], { env: { HYPERDRIVE_ID: hyperdriveId(origin) } })
