import { spawnSync } from 'node:child_process'
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { createInterface } from 'node:readline/promises'
import { setTimeout as sleep } from 'node:timers/promises'
import { parseEnv } from 'node:util'
import { die, run, spawn } from './run.mjs'

const { AbortSignal, fetch } = globalThis

const ENV_FILE = '.env.aws'
const INFRA = '-chdir=infra'
const REQUIRED = {
  TF_VAR_better_auth_secret: '32 文字以上のでたらめな文字列',
  TF_STATE_BUCKET: 'Terraform の状態を置く S3 のバケットの名前（はじめの 1 回の用意で作られます）',
  AWS_REGION: '公開先のリージョン（例: ap-northeast-1）',
}
const HEALTH_PATH = '/api/health'
const HEALTH_ATTEMPTS = 36
const HEALTH_WAIT_MS = 5000
const HEALTH_TIMEOUT_MS = 10000

const LOCAL_ENDPOINT =
  'AWS_ENDPOINT_URL が、環境変数か .env.aws に入っています（手元の Floci 向けの値です）。本物の AWS に公開するときは外して、もう一度流してください'
const VALUES_MISSING =
  '次の値が足りません。リポジトリの一番上の .env.aws に書くか、環境変数に入れてください（手順は README.md の「AWS に公開する」）'
const TERRAFORM_MISSING =
  'terraform が見つかりません。https://developer.hashicorp.com/terraform/install から入れて、もう一度流してください'
const NEEDS_APPROVAL =
  '当てる前の確かめを聞けません（端末につながっていません）。上の差分を読んで、当ててよければ --yes を付けて、もう一度流してください'
const CANCELLED = '中止しました。AWS には、何も当てていません'
const ASK = 'この変更を、本物の AWS に当てます。よろしいですか（y/N） '
const NOT_RUNNING = '公開は済みましたが、動いていません'

const valuesOf = () => ({
  ...(existsSync(ENV_FILE) ? parseEnv(readFileSync(ENV_FILE, 'utf8')) : {}),
  ...process.env,
})

const checked = (env) => {
  if (env.AWS_ENDPOINT_URL) die(LOCAL_ENDPOINT)
  const missing = Object.entries(REQUIRED).filter(([name]) => !env[name])
  if (missing.length > 0)
    die([VALUES_MISSING, ...missing.map(([name, meaning]) => `  ${name}: ${meaning}`)].join('\n'))
  if (spawnSync('terraform', ['version'], { stdio: 'ignore' }).error) die(TERRAFORM_MISSING)
  return env
}

const terraform = (env, ...args) =>
  run('terraform', [INFRA, ...args], { env: { ...env, TF_IN_AUTOMATION: '1' } })

const approved = async () => {
  if (process.argv.includes('--yes') || process.env.CI === 'true') return true
  if (!process.stdin.isTTY) die(NEEDS_APPROVAL)
  const prompt = createInterface({ input: process.stdin, output: process.stdout })
  const answer = await prompt.question(ASK)
  prompt.close()
  return /^y(es)?$/i.test(answer.trim())
}

const publish = async (env) => {
  run('pnpm', ['--filter', '@app/server', 'run', 'build:aws'], { env })
  terraform(env, 'init', '-input=false', `-backend-config=bucket=${env.TF_STATE_BUCKET}`)
  const folder = mkdtempSync(join(tmpdir(), 'aws-plan-'))
  process.on('exit', () => rmSync(folder, { recursive: true, force: true }))
  const plan = join(folder, 'plan')
  terraform(env, 'plan', '-input=false', `-out=${plan}`)
  if (!(await approved())) die(CANCELLED)
  terraform(env, 'apply', '-input=false', plan)
}

const domainOf = (env) => {
  const { status, stdout } = spawn('terraform', [INFRA, 'output', '-raw', 'domain'], {
    env,
    capture: true,
  })
  if (status !== 0) process.exit(status ?? 1)
  return stdout.trim()
}

const responds = async (url) => {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS) })
    return response.ok
  } catch {
    return false
  }
}

export const waitUntilHealthy = async (url) => {
  for (let attempt = 1; attempt <= HEALTH_ATTEMPTS; attempt++) {
    if (await responds(url)) return true
    if (attempt < HEALTH_ATTEMPTS) await sleep(HEALTH_WAIT_MS)
  }
  return false
}

const report = (message) => {
  process.stdout.write(`${message}\n`)
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${message}\n`)
}

const main = async () => {
  const env = checked(valuesOf())
  await publish(env)
  const url = `https://${domainOf(env)}`
  const healthy = await waitUntilHealthy(`${url}${HEALTH_PATH}`)
  report(healthy ? `公開できました: ${url}` : `${NOT_RUNNING}: ${url}${HEALTH_PATH}`)
  process.exitCode = healthy ? 0 : 1
}

if (import.meta.main) await main()
