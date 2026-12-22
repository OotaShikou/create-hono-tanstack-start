import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, writeFileSync } from 'node:fs'
import process from 'node:process'

const COMPOSE = ['compose', '-f', 'compose.aws.yaml']
const ENV_FILE = '.env.aws.local'
const STATE_BUCKET = 'terraform-state'
const FLOCI_LABEL = 'label=floci_namespace=my-app'
const FLOCI_ENDPOINT = 'http://localhost.floci.io:4566'
const SERVER_PORT = 4566
const EC2_PORT = 2203

const DOCKER_MISSING =
  'Docker が見つかりません。Docker Desktop などを入れてから、もう一度流してください'
const DOCKER_STOPPED =
  'Docker が動いていません。Docker Desktop などを起動してから、もう一度流してください'
const FLOCI_HINT =
  'Docker が動いているか、4566 番と 7001〜7099 番と 2200〜2203 番と 4500 番がほかで使われていないかを、確かめてください'
const NOT_DEPLOYED =
  '手元の AWS に、まだ何も載っていません。先に pnpm deploy:aws:local を流してください'
const USAGE = '使い方: node tools/aws-local.mjs deploy | destroy | e2e'

const die = (message) => {
  process.stderr.write(`${message}\n`)
  process.exit(1)
}

const spawn = (command, args, { quiet = false, capture = false, env = process.env } = {}) => {
  const result = spawnSync(command, args, {
    stdio: quiet ? 'ignore' : ['inherit', capture ? 'pipe' : 'inherit', 'inherit'],
    encoding: 'utf8',
    env,
  })
  if (result.error) throw result.error
  return result
}

const run = (command, args, { hint, env } = {}) => {
  const { status } = spawn(command, args, { env })
  if (status === 0) return
  if (hint) process.stderr.write(`${hint}\n`)
  process.exit(status ?? 1)
}

const toolArgs = (...args) => [...COMPOSE, 'run', '--rm', '-T', ...args]

const idsOf = (kind, flag) =>
  spawn('docker', [kind, 'ls', flag, '--filter', FLOCI_LABEL], { capture: true })
    .stdout.split('\n')
    .filter(Boolean)

const removeLabeled = (kind, flag, ...remove) => {
  const ids = idsOf(kind, flag)
  if (ids.length > 0) run('docker', [kind, ...remove, ...ids])
}

const ensureEnvFile = () => {
  if (existsSync(ENV_FILE)) return
  writeFileSync(ENV_FILE, `TF_VAR_better_auth_secret=${randomBytes(32).toString('base64url')}\n`, {
    mode: 0o600,
  })
  process.stdout.write(
    `${ENV_FILE} が無かったので、手元用の秘密の値で作りました（git には入りません）\n`,
  )
}

const ensureStateBucket = () => {
  const found = spawn('docker', toolArgs('aws', 's3api', 'head-bucket', '--bucket', STATE_BUCKET), {
    quiet: true,
  })
  if (found.status !== 0)
    run('docker', toolArgs('aws', 's3api', 'create-bucket', '--bucket', STATE_BUCKET))
}

const outputs = () => {
  const { status, stdout } = spawn('docker', toolArgs('terraform', 'output', '-json'), {
    capture: true,
  })
  const found = status === 0 ? JSON.parse(stdout) : {}
  if (!found.domain) die(NOT_DEPLOYED)
  return found
}

const serverUrl = ({ domain }) => `http://${domain.value}:${SERVER_PORT}`

const deploy = () => {
  ensureEnvFile()
  run('docker', [...COMPOSE, 'up', '--detach', '--wait', 'floci'], { hint: FLOCI_HINT })
  run('pnpm', ['--filter', '@app/server', 'run', 'build:aws'])
  ensureStateBucket()
  run('docker', toolArgs('terraform', 'init'))
  run('docker', toolArgs('terraform', 'apply', '-auto-approve'))
  process.stdout.write(`手元の AWS に載せました: ${serverUrl(outputs())}\n`)
}

const destroy = () => {
  removeLabeled('container', '-aq', 'rm', '--force')
  run('docker', [...COMPOSE, '--profile', 'tools', 'down', '--volumes'])
  removeLabeled('volume', '-q', 'rm')
  removeLabeled('network', '-q', 'rm')
}

const e2e = () => {
  const found = outputs()
  const hostEnv = Object.entries(process.env).filter(([name]) => !name.startsWith('AWS_'))
  run('pnpm', ['--filter', '@app/e2e-aws', 'e2e'], {
    env: {
      ...Object.fromEntries(hostEnv),
      E2E_SERVER_URL: serverUrl(found),
      E2E_FLOCI_ENDPOINT: FLOCI_ENDPOINT,
      E2E_NOTES_BUCKET: found.notes_bucket.value,
      E2E_EC2_URL: `http://127.0.0.1:${EC2_PORT}`,
    },
  })
}

const COMMANDS = { deploy, destroy, e2e }

const [command] = process.argv.slice(2)
if (!Object.hasOwn(COMMANDS, command)) die(USAGE)

const docker = spawnSync('docker', ['info'], { stdio: 'ignore' })
if (docker.error?.code === 'ENOENT') die(DOCKER_MISSING)
if (docker.status !== 0) die(DOCKER_STOPPED)

COMMANDS[command]()
