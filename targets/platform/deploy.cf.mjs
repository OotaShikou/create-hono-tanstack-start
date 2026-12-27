import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'
import { parseEnv } from 'node:util'
import { PLATFORM_WEB_WORKER } from './apps/api/src/limits.ts'
import api from './apps/api/cloudflare.config.ts'
import web from './apps/web/cloudflare.config.ts'
import { die, run } from './tools/run.mjs'
import { workersDevSibling } from './tools/workers-dev.mjs'

const SECRETS_FILE = '.env.deploy'
const SECRETS_PATH = join('apps', 'api', SECRETS_FILE)
const URL_KEYS = ['VITE_API_URL', 'VITE_PLATFORM_URL', 'WEB_ORIGIN']

const workerName = (config) =>
  (typeof config === 'function' ? config({ mode: 'production' }) : config).worker.name

const publishedUrl = (config, options) => {
  const output = run('cf', ['workers', 'get', workerName(config)], { capture: true, ...options })
  return output ? JSON.parse(output).subdomain?.url : undefined
}

const urlsFrom = (apiUrl) => {
  const webOrigin = workersDevSibling(apiUrl, workerName(web))
  return (
    webOrigin && {
      VITE_API_URL: apiUrl,
      VITE_PLATFORM_URL: workersDevSibling(apiUrl, PLATFORM_WEB_WORKER),
      WEB_ORIGIN: webOrigin,
    }
  )
}

const deployApi = () =>
  run('pnpm', ['--filter', '@app/api', 'run', 'deploy', '--secrets-file', SECRETS_FILE])

const text = existsSync(SECRETS_PATH) ? readFileSync(SECRETS_PATH, 'utf8') : ''
const secrets = parseEnv(text)
if (!secrets.PLATFORM_SECRET)
  die(
    process.env.GITHUB_ACTIONS
      ? `リポジトリの Settings → Secrets and variables → Actions の Secrets に、PLATFORM_SECRET を登録して、もう一度流してください。値は、プラットフォームの側の PLATFORM_SECRET と同じものを、そのまま使います（README.md の「持ち主の作業」の 2）`
      : `${SECRETS_PATH} に PLATFORM_SECRET を書いてください。プラットフォーム（共通のログイン）に、消された利用者を聞くときの合言葉で、プラットフォームの側の PLATFORM_SECRET と同じ値です（git には入りません）。

プラットフォームの側の PLATFORM_SECRET の値を、そのまま写します:
  echo 'PLATFORM_SECRET=<同じ値>' >> ${SECRETS_PATH}`,
  )

const values = {
  VITE_API_URL: process.env.VITE_API_URL,
  VITE_PLATFORM_URL: process.env.VITE_PLATFORM_URL,
  WEB_ORIGIN: secrets.WEB_ORIGIN,
}
const missingUrls = () => URL_KEYS.filter((key) => !values[key])

const askForUrls = (base) => {
  const reason = base
    ? `サーバの公開先（${base}）は workers.dev ではない`
    : 'サーバの公開先の URL が取れなかった'
  die(
    `${reason}ので、次の値を自動では決められません: ${missingUrls().join('・')}
VITE_ で始まる値は環境変数に、WEB_ORIGIN は ${SECRETS_PATH} に書いて（GitHub の Actions なら、Settings の Variables に、同じ名前で登録して）、もう一度流してください。独自ドメインのときの書き方は、README の「ログインを設定する」の「公開するとき」にあります`,
  )
}

const addUrls = (base) => {
  const derived = urlsFrom(base) ?? askForUrls(base)
  const added = Object.fromEntries(missingUrls().map((key) => [key, derived[key]]))
  Object.assign(values, added)
  if (added.WEB_ORIGIN) {
    appendFileSync(
      SECRETS_PATH,
      `${text.endsWith('\n') ? '' : '\n'}WEB_ORIGIN=${added.WEB_ORIGIN}\n`,
    )
    process.env.WEB_ORIGIN = added.WEB_ORIGIN
  }
  const lines = Object.entries(added).map(([key, value]) => `${key}=${value}\n`)
  process.stdout.write(`公開先の URL を決めました:\n${lines.join('')}`)
}

const known = values.VITE_API_URL || publishedUrl(api, { soft: true })
if (known && missingUrls().length) addUrls(known)
const serverComplete = Boolean(values.WEB_ORIGIN)
if (missingUrls().length)
  process.stdout.write(
    `${workerName(api)} の公開先は、まだ分かりません（はじめての公開のときは、こうなります）。サーバを先に公開してから、公開先の URL を決めます\n`,
  )

deployApi()
if (missingUrls().length) addUrls(publishedUrl(api))
run('pnpm', ['--filter', '@app/web', 'run', 'deploy'], {
  env: { VITE_API_URL: values.VITE_API_URL, VITE_PLATFORM_URL: values.VITE_PLATFORM_URL },
})
if (!serverComplete) deployApi()

process.stdout.write(`公開しました: ${values.WEB_ORIGIN}\n`)
