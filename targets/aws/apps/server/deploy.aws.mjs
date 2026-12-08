import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import process from 'node:process'
import { parseEnv } from 'node:util'

const COMPOSE_FILE = '../../compose.aws.yaml'
const OUTPUTS_FILE = 'cdk.out/outputs.json'
const BUNDLE_DIR = 'dist/aws'
const FLOCI = {
  AWS_ENDPOINT_URL: 'http://localhost:4566',
  AWS_ACCESS_KEY_ID: 'test',
  AWS_SECRET_ACCESS_KEY: 'test',
  AWS_REGION: 'us-east-1',
  AWS_DEFAULT_REGION: 'us-east-1',
  AWS_PROFILE: undefined,
  AWS_SESSION_TOKEN: undefined,
}

const local = process.argv.includes('--local')
const destroy = process.argv.includes('--destroy')
const envFile = local ? '../../.env.aws.local' : '../../.env.aws'
const env = local ? FLOCI : {}

const die = (message) => {
  process.stderr.write(`${message}\n`)
  process.exit(1)
}

const run = (command, args, hint = '') => {
  const { error, status } = spawnSync(command, args, {
    stdio: 'inherit',
    env: { ...process.env, ...env },
  })
  if (error?.code === 'ENOENT')
    die(`${command} が見つかりません。入れてから、もう一度流してください`)
  if (error) throw error
  if (status !== 0) {
    if (hint) process.stderr.write(`${hint}\n`)
    process.exit(status ?? 1)
  }
}

const valueOf = (name) => process.env[name] || parseEnv(readFileSync(envFile, 'utf8'))[name]

const withUrl = (text, url) =>
  `${text.replace(/^BETTER_AUTH_URL=.*\n?/m, '').replace(/\n*$/, '\n')}BETTER_AUTH_URL=${url}\n`

const deploy = () => {
  run('cdk', [
    'deploy',
    '--require-approval',
    'never',
    '--no-notices',
    '--outputs-file',
    OUTPUTS_FILE,
  ])
  const [{ Url }] = Object.values(JSON.parse(readFileSync(OUTPUTS_FILE, 'utf8')))
  return Url.replace(/\/$/, '')
}

if (!local && process.env.AWS_ENDPOINT_URL)
  die(
    'AWS_ENDPOINT_URL が入っています（手元の Floci 向けの値です）。本番に公開するときは外して、もう一度流してください',
  )

if (!existsSync(envFile)) {
  if (!local)
    die(
      '.env.aws がありません。リポジトリの一番上に作り、BETTER_AUTH_SECRET=<32 文字以上のでたらめな文字列> の 1 行を書いてください（手順は README.md の「AWS に公開する」）',
    )
  writeFileSync(
    envFile,
    `BETTER_AUTH_SECRET=${randomBytes(32).toString('base64url')}\nBETTER_AUTH_URL=\n`,
    { mode: 0o600 },
  )
}
if (!valueOf('BETTER_AUTH_SECRET'))
  die(`${envFile} の BETTER_AUTH_SECRET が空です。32 文字以上のでたらめな文字列を書いてください`)

if (local)
  run(
    'docker',
    ['compose', '-f', COMPOSE_FILE, 'up', '--detach', '--wait'],
    'Docker が動いているか（Docker Desktop などを起動します）、4566 番と 7001〜7099 番がほかで使われていないかを、確かめてください',
  )
run('pnpm', ['run', 'build:aws'])
if (local) {
  const response = await globalThis.fetch(`${FLOCI.AWS_ENDPOINT_URL}/_floci/ca.pem`)
  if (!response.ok) die(`Floci の CA を取れませんでした（${response.status}）`)
  writeFileSync(`${BUNDLE_DIR}/floci-ca.pem`, await response.text())
}

if (destroy) {
  run('cdk', ['destroy', '--no-notices', ...(local ? ['--force'] : [])])
} else {
  run('cdk', ['bootstrap', '--no-notices'])
  let url = deploy()
  if (local ? valueOf('BETTER_AUTH_URL') !== url : !valueOf('BETTER_AUTH_URL')) {
    writeFileSync(envFile, withUrl(readFileSync(envFile, 'utf8'), url))
    url = deploy()
  }
  process.stdout.write(`公開できました: ${url}\n`)
}
