import { Buffer } from 'node:buffer'
import { spawn as spawnChild, spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, writeFileSync } from 'node:fs'
import { connect } from 'node:net'
import { constants } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { setTimeout as sleep } from 'node:timers/promises'
import { URL } from 'node:url'
import { die, run, spawn } from './run.mjs'

const CALLER = process.cwd()
process.chdir(join(import.meta.dirname, '..'))

const COMPOSE = ['compose', '-f', 'compose.aws.yaml']
const ENV_FILE = '.env.aws.local'
const STATE_BUCKET = 'terraform-state'
const FLOCI_LABEL = 'label=floci_namespace=my-app'
const FLOCI_ENDPOINT = 'http://localhost.floci.io:4566'
const SERVER_PORT = 4566
const LOCAL_AWS = {
  AWS_ENDPOINT_URL: FLOCI_ENDPOINT,
  AWS_ACCESS_KEY_ID: 'test',
  AWS_SECRET_ACCESS_KEY: 'test',
  AWS_REGION: 'us-east-1',
}
const DATABASE_WAIT_SECONDS = 30
const DATABASE_PROBE_TIMEOUT_MS = 2000
const POSTGRES_SSL_REQUEST = Buffer.from([0, 0, 0, 8, 4, 210, 22, 47])
const POSTGRES_SSL_ANSWERS = ['S', 'N']
const FORWARDED_SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP']

const DOCKER_MISSING =
  'Docker が見つかりません。Docker Desktop などを入れてから、もう一度流してください'
const DOCKER_STOPPED =
  'Docker が動いていません。Docker Desktop などを起動してから、もう一度流してください'
const FLOCI_HINT =
  'Docker が動いているか、4566 番と 7001〜7099 番と 2200〜2203 番と 4500 番がほかで使われていないかを、確かめてください'
const NOT_DEPLOYED =
  '手元の AWS に、まだ何も載っていません。先に pnpm deploy:aws:local を流してください'
const PREPARING = '手元の AWS（Floci）を用意します。初回は 2〜3 分かかります'
const SECRET_UNREADABLE =
  '手元の AWS から、DB の接続の情報を読めませんでした。pnpm destroy:aws:local で空に戻してから、もう一度流してください'
const DATABASE_UNREACHABLE =
  '手元の AWS の DB（RDS）に届きません。Docker が動いているか、7001〜7099 番がほかで使われていないかを、確かめてください。直らないときは、pnpm destroy:aws:local で空に戻してから、もう一度流してください'
const USAGE = '使い方: node tools/aws-local.mjs deploy | destroy | e2e | with <コマンド> [引数…]'

const toolArgs = (...args) => [...COMPOSE, 'run', '--rm', '-T', ...args]

const hostEnv = () => Object.entries(process.env).filter(([name]) => !name.startsWith('AWS_'))

const outputEnv = (found, prefix = '') =>
  Object.entries(found).map(([name, { value }]) => [`${prefix}${name.toUpperCase()}`, value])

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

const deployedOutputs = () => {
  const { status, stdout } = spawn('docker', toolArgs('terraform', 'output', '-json'), {
    quiet: true,
    capture: true,
  })
  return status === 0 ? JSON.parse(stdout) : {}
}

const isDeployed = (found) => Boolean(found.domain && found.server_secret)

const outputs = () => {
  const found = deployedOutputs()
  if (!isDeployed(found)) die(NOT_DEPLOYED)
  return found
}

const serverUrl = ({ domain }) => `http://${domain.value}:${SERVER_PORT}`

const startFloci = () => {
  ensureEnvFile()
  run('docker', [...COMPOSE, 'up', '--detach', '--wait', 'floci'], { hint: FLOCI_HINT })
}

const provision = () => {
  run('pnpm', ['--filter', '@app/server', 'run', 'build:aws'])
  ensureStateBucket()
  run('docker', toolArgs('terraform', 'init'))
  run('docker', toolArgs('terraform', 'apply', '-auto-approve'))
}

const preparedOutputs = () => {
  const found = deployedOutputs()
  if (isDeployed(found)) return found
  process.stdout.write(`${PREPARING}\n`)
  provision()
  return outputs()
}

const readDatabase = (secretName) => {
  const secret = ['--secret-id', secretName, '--query', 'SecretString', '--output', 'text']
  const { status, stdout } = spawn(
    'docker',
    toolArgs('aws', 'secretsmanager', 'get-secret-value', ...secret),
    { capture: true },
  )
  if (status !== 0) die(SECRET_UNREADABLE)
  return JSON.parse(stdout).database
}

const databaseUrl = ({ host, port, username, password, dbname }) => {
  const url = new URL('postgresql://localhost')
  Object.assign(url, { username, password, hostname: host, port: String(port) })
  url.pathname = `/${dbname}`
  return url.href
}

const answersPostgres = ({ host, port }) =>
  new Promise((resolve) => {
    const socket = connect({ host, port })
    const finish = (answered) => {
      socket.destroy()
      resolve(answered)
    }
    socket.setTimeout(DATABASE_PROBE_TIMEOUT_MS, () => finish(false))
    socket.once('error', () => finish(false))
    socket.once('connect', () => socket.write(POSTGRES_SSL_REQUEST))
    socket.once('data', (data) =>
      finish(POSTGRES_SSL_ANSWERS.includes(String.fromCharCode(data[0]))),
    )
  })

const waitForDatabase = async (database) => {
  for (let second = 0; second < DATABASE_WAIT_SECONDS; second++) {
    if (await answersPostgres(database)) return
    await sleep(1000)
  }
  die(DATABASE_UNREACHABLE)
}

const flow = ([command, ...args], env) =>
  new Promise((resolve) => {
    const child = spawnChild(command, args, { cwd: CALLER, env, stdio: 'inherit' })
    for (const signal of FORWARDED_SIGNALS) process.on(signal, () => child.kill(signal))
    child.on('error', (error) => die(error.message))
    child.on('exit', (code, signal) => resolve(code ?? 128 + constants.signals[signal]))
  })

const deploy = () => {
  startFloci()
  provision()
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
  run('pnpm', ['--filter', '@app/e2e-aws', 'e2e'], {
    env: {
      ...Object.fromEntries([...hostEnv(), ...outputEnv(found, 'E2E_')]),
      E2E_SERVER_URL: serverUrl(found),
      E2E_FLOCI_ENDPOINT: FLOCI_ENDPOINT,
    },
  })
}

const withDatabase = async (command) => {
  startFloci()
  const found = preparedOutputs()
  const database = readDatabase(found.server_secret.value)
  await waitForDatabase(database)
  const env = Object.fromEntries([
    ...hostEnv(),
    ...outputEnv(found),
    ...Object.entries(LOCAL_AWS),
    ['DATABASE_URL', databaseUrl(database)],
  ])
  process.exitCode = await flow(command, env)
}

const COMMANDS = { deploy, destroy, e2e, with: withDatabase }

const [command, ...rest] = process.argv.slice(2)
if (!Object.hasOwn(COMMANDS, command) || (command === 'with' && rest.length === 0)) die(USAGE)

const docker = spawnSync('docker', ['info'], { stdio: 'ignore' })
if (docker.error?.code === 'ENOENT') die(DOCKER_MISSING)
if (docker.status !== 0) die(DOCKER_STOPPED)

await COMMANDS[command](rest)
