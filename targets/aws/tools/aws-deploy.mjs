import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import process from 'node:process'
import { parseEnv } from 'node:util'

const ENV_FILE = '.env.aws'
const REQUIRED = {
  TF_VAR_better_auth_secret: '32 文字以上のでたらめな文字列',
  TF_STATE_BUCKET: 'Terraform の状態を置く S3 のバケットの名前（先に 1 回だけ、自分で作ります）',
  AWS_REGION: '公開先のリージョン（例: ap-northeast-1）',
}

const LOCAL_ENDPOINT =
  'AWS_ENDPOINT_URL が、環境変数か .env.aws に入っています（手元の Floci 向けの値です）。本物の AWS に公開するときは外して、もう一度流してください'
const ENV_FILE_MISSING =
  '.env.aws がありません。リポジトリの一番上に作り、TF_VAR_better_auth_secret=<32 文字以上のでたらめな文字列>・TF_STATE_BUCKET=<状態を置く S3 のバケットの名前>・AWS_REGION=<公開先のリージョン。例: ap-northeast-1> の 3 行を書いてください（手順は README.md の「AWS に公開する」）'
const TERRAFORM_MISSING =
  'terraform が見つかりません。https://developer.hashicorp.com/terraform/install から入れて、もう一度流してください'

const die = (message) => {
  process.stderr.write(`${message}\n`)
  process.exit(1)
}

if (!existsSync(ENV_FILE)) die(ENV_FILE_MISSING)

const env = { ...parseEnv(readFileSync(ENV_FILE, 'utf8')), ...process.env }

if (env.AWS_ENDPOINT_URL) die(LOCAL_ENDPOINT)

for (const [name, meaning] of Object.entries(REQUIRED))
  if (!env[name]) die(`${ENV_FILE} の ${name} が空です。${meaning}を書いてください`)

if (spawnSync('terraform', ['version'], { stdio: 'ignore' }).error) die(TERRAFORM_MISSING)

const run = (command, args) => {
  const { status } = spawnSync(command, args, { stdio: 'inherit', env })
  if (status !== 0) process.exit(status ?? 1)
}

run('pnpm', ['--filter', '@app/server', 'run', 'build:aws'])
run('terraform', ['-chdir=infra', 'init', `-backend-config=bucket=${env.TF_STATE_BUCKET}`])
run('terraform', ['-chdir=infra', 'apply'])

const { stdout } = spawnSync('terraform', ['-chdir=infra', 'output', '-raw', 'domain'], {
  encoding: 'utf8',
  env,
})
process.stdout.write(`公開できました: https://${stdout.trim()}\n`)
