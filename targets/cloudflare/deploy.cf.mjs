import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'
import { parseEnv } from 'node:util'
import api from './apps/api/cloudflare.config.ts'
import web from './apps/web/cloudflare.config.ts'
import { die, run } from './tools/run.mjs'

const SECRETS_FILE = '.env.deploy'
const SECRETS_PATH = join('apps', 'api', SECRETS_FILE)

const workerName = (config) =>
  (typeof config === 'function' ? config({ mode: 'production' }) : config).worker.name

const workerUrl = (config) => {
  const name = workerName(config)
  const url = JSON.parse(run('cf', ['workers', 'get', name], { capture: true })).subdomain?.url
  if (!url)
    die(
      `${name} の公開先の URL が取れませんでした。${SECRETS_PATH} に BETTER_AUTH_URL（サーバの URL）と WEB_ORIGIN（画面の URL）を書いて、もう一度流してください`,
    )
  return url
}

const deployApi = () =>
  run('pnpm', ['--filter', '@app/api', 'run', 'deploy', '--secrets-file', SECRETS_FILE])

const text = existsSync(SECRETS_PATH) ? readFileSync(SECRETS_PATH, 'utf8') : ''
const secrets = parseEnv(text)
if (!secrets.BETTER_AUTH_SECRET)
  die(
    process.env.GITHUB_ACTIONS
      ? `リポジトリの Settings → Secrets and variables → Actions の Secrets に、BETTER_AUTH_SECRET を登録して、もう一度流してください。値は、手元の ${SECRETS_PATH} にあるものを、そのまま使います（README.md の「GitHub Actions で、main に入るたびに公開する」）`
      : `${SECRETS_PATH} に BETTER_AUTH_SECRET を書いてください。公開したサーバがログインの情報を守る秘密の値で、32 バイト以上のでたらめな文字列です（git には入りません）。

作る例:
  node -e "console.log('BETTER_AUTH_SECRET=' + require('node:crypto').randomBytes(32).toString('base64url'))" >> ${SECRETS_PATH}

別の PC で取ってきたときは、新しく作らず、元の PC のこのファイルを写してください。値が変わると、ログインしている人が全員外れます`,
  )

deployApi()
const apiUrl = secrets.BETTER_AUTH_URL || workerUrl(api)
run('pnpm', ['--filter', '@app/web', 'run', 'deploy'], { env: { VITE_API_URL: apiUrl } })
const webUrl = secrets.WEB_ORIGIN || workerUrl(web)

const missing = [
  ['BETTER_AUTH_URL', apiUrl],
  ['WEB_ORIGIN', webUrl],
].filter(([key]) => !secrets[key])
if (missing.length) {
  const added = missing.map(([key, value]) => `${key}=${value}\n`).join('')
  appendFileSync(SECRETS_PATH, `${text.endsWith('\n') ? '' : '\n'}${added}`)
  Object.assign(process.env, Object.fromEntries(missing))
  deployApi()
}

process.stdout.write(`公開しました: ${webUrl}\n`)
