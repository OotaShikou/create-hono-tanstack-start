#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, parse, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const NODE_MAJOR = 26

const die = (message) => {
  console.error(message)
  process.exit(1)
}

if (Number(process.versions.node.split('.')[0]) < NODE_MAJOR)
  die(
    `Node.js ${NODE_MAJOR} 以上が要ります（いまは ${process.version}）。Node.js を上げてから、もう一度流してください。`,
  )

const { parseArgs } = await import('node:util')
const { cancel, confirm, intro, isCancel, log, outro, select, text } =
  await import('@clack/prompts')

const HERE = dirname(fileURLToPath(import.meta.url))
const TEMPLATE = join(HERE, 'template')
const TARGETS = join(HERE, 'targets')
const PLACEHOLDER = 'my-app'
const PLATFORM_PLACEHOLDER = 'my-platform'
const PLATFORM_TARGET = 'platform'
const BRANCH = 'main'
const LIMITS = join('apps', 'api', 'src', 'limits.ts')
const MOBILE_ONLY = /\bexpo\b|mobile/i
const CLOUDFLARE_ONLY = /cloudflare|workerd|wrangler|\bcf\b/i
const OWN_LOGIN_ONLY =
  /better-auth|BETTER_AUTH|GOOGLE_CLIENT|GITHUB_CLIENT|\/api\/auth\/|scrypt|login-form|password-input|PasswordInput|clearRpcCache/i
const OWN_LOGIN_PATHS = [
  'apps/api/src/auth.ts',
  'apps/api/src/db/schema/auth.ts',
  'apps/api/src/routes/signInOptions.ts',
  'apps/api/tests/auth.test.ts',
  'apps/web/src/lib/auth-client.ts',
  'apps/web/src/routes/login.tsx',
  'packages/rpc/src/features/signIn',
  'packages/rpc/src/features/signInOptions',
]
const PLATFORM_HOME = {
  from: 'apps/web/src/routes/_app/index.tsx',
  to: 'apps/web/src/routes/_app/notes.tsx',
  route: ["createFileRoute('/_app/')", "createFileRoute('/_app/notes')"],
}
const PLATFORM_NAME = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/
const PLATFORM_NAME_MAX = 40
const LEFTOVERS = ['.git', '.DS_Store']
const PERSONAL_DIRS = ['Desktop', 'Documents', 'Downloads']
const TAGGED_LINE = /^(- )?\[([a-z-]+)\] /
const APPENDED = ['_gitignore', '.dockerignore', '.env.example', '.prettierignore']
const MERGED_FIELDS = ['scripts', 'dependencies', 'devDependencies']
const SORTED_FIELDS = ['dependencies', 'devDependencies']
const DEPLOY_CHOICES = {
  cloudflare: { label: 'Cloudflare', hint: 'サーバと画面を Workers に出します' },
  aws: { label: 'AWS', hint: 'CloudFront + Lambda + RDS' },
  node: { label: 'Node.js のサーバ', hint: 'Docker。自分のサーバや VPS に' },
}
const DEPLOYS = Object.keys(DEPLOY_CHOICES)
const DBS = ['postgres', 'sqlite']
const DB_CHOICES = {
  cloudflare: [
    {
      value: 'postgres',
      label: 'PostgreSQL',
      hint: '既定。Hyperdrive を通して、Neon などにつなぎます',
    },
    { value: 'sqlite', label: 'SQLite', hint: 'D1' },
  ],
  node: [
    { value: 'postgres', label: 'PostgreSQL', hint: '既定' },
    { value: 'sqlite', label: 'SQLite', hint: 'libSQL。ファイルか、Turso など' },
  ],
}
const POSTGRES_ONLY = [
  [({ deploy }) => deploy === 'aws', '--deploy aws は PostgreSQL（RDS）で動かします'],
  [(values) => values['docker-db'], '--docker-db は手元の PostgreSQL を Docker で動かします'],
]
const PLATFORM_ONLY = [
  [
    ({ deploy }) => deploy !== undefined && deploy !== 'cloudflare',
    ({ deploy }) => `--deploy ${deploy}`,
  ],
  [({ db }) => db !== undefined && db !== 'sqlite', ({ db }) => `--db ${db}`],
  [(values) => values['docker-db'], () => '--docker-db'],
  [(values) => values.expo, () => '--expo'],
]
const OPTIONS = {
  db: { type: 'string' },
  'docker-db': { type: 'boolean' },
  expo: { type: 'boolean' },
  deploy: { type: 'string' },
  platform: { type: 'string' },
  install: { type: 'boolean' },
  yes: { type: 'boolean', short: 'y' },
  help: { type: 'boolean', short: 'h' },
}
const RENAMED_OPTIONS = { '--aws': '--deploy aws', '--node': '--deploy node' }
const USAGE = `使い方: npm create hono-tanstack-start@latest [フォルダ] -- [--deploy cloudflare|aws|node] [--db postgres|sqlite] [--docker-db] [--no-expo] [--platform <名前>] [--no-install] [--yes]

  フォルダ      作る場所。「.」なら今のフォルダ（空のとき）に作る
  --deploy      どこにデプロイするか。cloudflare（既定）・aws（CloudFront + Lambda + RDS）・node（Node.js のサーバ。Docker）。選んだ 1 つに合うものだけを作る
  --db          DB の種類。postgres（既定）か sqlite（cloudflare では D1、node では libSQL）。aws は postgres（RDS）だけ
  --docker-db   手元の PostgreSQL を Docker で動かす（既定は、何も入れずに動く PGlite）。postgres のときだけ
  --no-expo     スマホアプリ（Expo）を入れない
  --expo        スマホアプリ（Expo）を入れる（既定）
  --platform    ログインを自分で持たず、共通のログインと課金を持つプラットフォームに聞くアプリを作る。<名前> は、プラットフォームの Worker の名前の頭（<名前>-api・<名前>-web）。cloudflare・sqlite・スマホなしでだけ使える（聞かずに、この組み合わせにする）
  --no-install  作ったあとに pnpm install をしない
  --yes, -y     何も聞かずに既定で作る（作ったあとの起動もしない）
  --help, -h    この説明を出す

何も付けずに端末で流すと、フラグで決まっていないものを、この順に選べます。
  1. 作るフォルダの名前
  2. どこにデプロイしますか？ Cloudflare（既定）・AWS・Node.js のサーバ
  3. DB はどうしますか？ PostgreSQL か SQLite（AWS は PostgreSQL だけなので聞きません）
  4. 手元の PostgreSQL はどう動かしますか？ PGlite か Docker（PostgreSQL のとき）
  5. Expo（スマホアプリ）も入れますか？
--yes か、端末につながっていないときは、聞かずに既定（Cloudflare・PostgreSQL・PGlite・Expo あり）で作ります。

作ると、pnpm install まで流します。対話のときは、そのまま手元で起動する（pnpm dev）かを聞きます。
公開は、cloudflare なら pnpm deploy:cf、aws なら pnpm deploy:aws（手元の Floci で試すのは pnpm deploy:aws:local。Docker が要ります。DB の RDS は公開のときに一緒にできます）、node なら pnpm build:node のあと pnpm start です。`
const GIT_NOTES = {
  existing:
    'すでに git の管理の中にあるフォルダなので、git init はしていません。コミット前の確認（husky）は、このフォルダが git リポジトリの一番上（.git がある場所）のときだけ入ります。',
  missing:
    'git が見つからなかったので、git init と依存の追加（pnpm install）はしていません。コミット前の確認（husky）は git を使うので、git を入れて git init をしてから、pnpm install してください。',
}
const PNPM_NOTE =
  'pnpm が見つからなかったので、依存は入れていません。pnpm を入れて（npm install -g pnpm）から、上の手順を進めてください。'

const read = (path) => readFileSync(path, 'utf8')

const argsMessage = ({ code, message }) => {
  const name = message.match(/'(?:-\w, )?(--?[\w-]+)/)?.[1]
  if (name === undefined) return message
  if (code === 'ERR_PARSE_ARGS_UNKNOWN_OPTION')
    return name in RENAMED_OPTIONS
      ? `${name} は、${RENAMED_OPTIONS[name]} になりました`
      : `知らないオプションです: ${name}`
  if (code === 'ERR_PARSE_ARGS_INVALID_OPTION_VALUE')
    return OPTIONS[name.slice(2)]?.type === 'boolean'
      ? `${name} には、値を付けられません`
      : `${name} には、値が要ります`
  return message
}

const readArgs = () => {
  try {
    return parseArgs({ allowPositionals: true, allowNegative: true, options: OPTIONS })
  } catch (error) {
    return die(`${argsMessage(error)}\n\n${USAGE}`)
  }
}

const chosen = (answer) => {
  if (!isCancel(answer)) return answer
  cancel('やめました')
  return process.exit(1)
}

const YES_NO = { initialValue: true, active: 'はい', inactive: 'いいえ' }

const askStart = async () =>
  (await confirm({ ...YES_NO, message: 'このまま手元で起動しますか？', withGuide: false })) === true

const nameOf = (typed) => typed?.trim() || PLACEHOLDER

const askDir = async () =>
  nameOf(
    chosen(
      await text({
        message: '作るフォルダの名前（「.」なら今のフォルダ）',
        placeholder: PLACEHOLDER,
        defaultValue: PLACEHOLDER,
        validate: (typed) => folderProblem(resolve(nameOf(typed))),
      }),
    ),
  )

const askDeploy = async (db) =>
  chosen(
    await select({
      message: 'どこにデプロイしますか？',
      options: Object.entries(DEPLOY_CHOICES).map(([value, { label, hint }]) =>
        value === 'aws' && db === 'sqlite'
          ? { value, label, hint: 'SQLite では選べません。PostgreSQL だけです', disabled: true }
          : { value, label, hint },
      ),
      showInstructions: false,
    }),
  )

const askDb = async (deploy) =>
  chosen(
    await select({
      message: 'DB はどうしますか？',
      options: DB_CHOICES[deploy],
      showInstructions: false,
    }),
  )

const askDockerDb = async () =>
  chosen(
    await select({
      message: '手元の PostgreSQL はどう動かしますか？',
      options: [
        { value: false, label: 'PGlite', hint: '既定。何も入れずに動きます' },
        { value: true, label: 'Docker', hint: 'Docker が要ります' },
      ],
      showInstructions: false,
    }),
  )

const decideDb = async (values, deploy) => {
  if (values.db !== undefined) return values.db
  if (deploy === 'aws') {
    log.info('DB は RDS の PostgreSQL です')
    return 'postgres'
  }
  if (values['docker-db']) {
    log.info('DB は PostgreSQL にします（--docker-db は PostgreSQL のときだけ使えます）')
    return 'postgres'
  }
  return askDb(deploy)
}

const choiceLine = ({ deploy, db, dockerDb, expo, platform }) =>
  [
    `公開先: ${DEPLOY_CHOICES[deploy].label}`,
    `DB: ${db === 'postgres' ? `PostgreSQL（手元は ${dockerDb ? 'Docker' : 'PGlite'}）` : 'SQLite'}`,
    `スマホアプリ: ${expo ? 'あり' : 'なし'}`,
    ...(platform ? [`ログイン: プラットフォーム（${platform}）`] : []),
  ].join(' ／ ')

const PLATFORM_CHOICES = { deploy: 'cloudflare', db: 'sqlite', dockerDb: false, expo: false }

const askChoices = async (values) => {
  const deploy = values.deploy ?? (await askDeploy(values.db))
  const db = await decideDb(values, deploy)
  const dockerDb = values['docker-db'] ?? (db === 'postgres' && (await askDockerDb()))
  const expo =
    values.expo ??
    chosen(await confirm({ ...YES_NO, message: 'Expo（スマホアプリ）も入れますか？' }))
  return { deploy, db, dockerDb, expo }
}

const defaultChoices = (values) => ({
  deploy: values.deploy ?? DEPLOYS[0],
  db: values.db ?? DBS[0],
  dockerDb: values['docker-db'] ?? false,
  expo: values.expo ?? true,
})

const choicesOf = (values, interactive) => {
  if (values.platform) return PLATFORM_CHOICES
  return interactive ? askChoices(values) : defaultChoices(values)
}

const answers = async ({ values, positionals: [named] }, interactive) => {
  if (interactive) intro('create-hono-tanstack-start')
  const dir = named || (interactive ? await askDir() : PLACEHOLDER)
  const problem = folderProblem(resolve(dir))
  if (problem) die(problem)
  const result = { dir, platform: values.platform, ...(await choicesOf(values, interactive)) }
  if (interactive) {
    log.info(choiceLine(result))
    outro('この内容で作ります')
  }
  return result
}

const projectName = (target) =>
  basename(target)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .slice(0, 40)
    .replace(/^-+|-+$/g, '')
    .replace(/^(?=\d)/, 'app-') || PLACEHOLDER

const isEmpty = (dir) =>
  !existsSync(dir) || readdirSync(dir).every((entry) => LEFTOVERS.includes(entry))

const realPathOf = (dir) => (existsSync(dir) ? realpathSync(dir) : dir)

const isPersonal = (dir) => {
  const home = realPathOf(homedir())
  const real = realPathOf(dir)
  return (
    real === home ||
    real === parse(real).root ||
    (dirname(real) === home && PERSONAL_DIRS.includes(basename(real)))
  )
}

const isFile = (path) => existsSync(path) && !statSync(path).isDirectory()

const isHere = (target) => target === process.cwd()

const FOLDER_PROBLEMS = [
  [
    isPersonal,
    (target) =>
      `${target} は、ふだん使うフォルダ（ホーム・デスクトップ・書類・ダウンロード）かディスクの一番上なので、ここには作りません。新しいフォルダを作ってその中で実行するか、フォルダの名前を指定してください`,
  ],
  [isFile, (target) => `${target} は、ファイルです。別の名前か、空のフォルダを指定してください`],
  [
    (target) => !isEmpty(target),
    (target) =>
      isHere(target)
        ? `今のフォルダは空ではありません（${target}）。空のフォルダで実行するか、フォルダの名前を指定してください`
        : `${target} は空ではありません。別の名前か、空のフォルダを指定してください`,
  ],
]

const folderProblem = (target) => FOLDER_PROBLEMS.find(([applies]) => applies(target))?.[1](target)

const objectEnd = (lines, start, pattern) => {
  const indent = lines[start].match(/^(\s+)\{$/)?.[1]
  if (indent === undefined) return -1
  const end = lines.findIndex((line, i) => i > start && line.replace(/,$/, '') === `${indent}}`)
  const ownKeys = lines.slice(start + 1, end).filter((line) => line.startsWith(`${indent}  "`))
  return ownKeys.some((line) => pattern.test(line)) ? end : -1
}

const withoutJson = (text, pattern) => {
  const lines = text.split('\n')
  const kept = []
  for (let i = 0; i < lines.length; i++) {
    const end = objectEnd(lines, i, pattern)
    if (end > i) i = end
    else if (!pattern.test(lines[i])) kept.push(lines[i])
  }
  return kept.join('\n').replace(/,(\s*[\]}])/g, '$1')
}

const withoutPackage = (text, pattern) => {
  const pkg = JSON.parse(text)
  for (const field of MERGED_FIELDS)
    for (const key of Object.keys(pkg[field] ?? {})) if (pattern.test(key)) delete pkg[field][key]
  return `${JSON.stringify(pkg, null, 2)}\n`
}

const withoutLines = (text, pattern) => {
  const lines = text.split('\n')
  const kept = lines.filter((line) => !pattern.test(line))
  const joined = kept.join('\n')
  return kept.length === lines.length ? joined : joined.replace(/\n{3,}/g, '\n\n')
}

const without = (path, text, pattern) => {
  if (basename(path) === 'package.json') return withoutPackage(text, pattern)
  if (path.endsWith('.json')) return withoutJson(text, pattern)
  return withoutLines(text, pattern)
}

const withWebReactOfExpo = (target) => {
  const readPackage = (app) => JSON.parse(read(join(target, 'apps', app, 'package.json')))
  const { react } = readPackage('mobile').dependencies
  const web = readPackage('web')
  Object.assign(web.dependencies, { react, 'react-dom': react })
  writeFileSync(join(target, 'apps', 'web', 'package.json'), `${JSON.stringify(web, null, 2)}\n`)
}

const sortedKeys = (object) =>
  Object.fromEntries(
    Object.keys(object)
      .sort()
      .map((key) => [key, object[key]]),
  )

const mergedPackage = (base, extra) => {
  const pkg = JSON.parse(base)
  for (const [key, value] of Object.entries(JSON.parse(extra)))
    if (MERGED_FIELDS.includes(key)) pkg[key] = { ...pkg[key], ...value }
    else if (!(key in pkg)) pkg[key] = value
  for (const field of SORTED_FIELDS) if (pkg[field]) pkg[field] = sortedKeys(pkg[field])
  return `${JSON.stringify(pkg, null, 2)}\n`
}

const appended = (base, extra) => `${base.replace(/\n+$/, '')}\n\n${extra}`

const sectionsOf = (text) =>
  text.split(/^(?=## )/m).map((section) => `${section.replace(/\n+$/, '')}\n\n`)

const withSections = (base, extra) => {
  const sections = sectionsOf(base)
  const added = []
  for (const section of sectionsOf(extra)) {
    const at = sections.findIndex((old) => old.split('\n')[0] === section.split('\n')[0])
    if (at === -1) added.push(section)
    else sections[at] = section
  }
  return `${[...sections, ...added].join('').replace(/\n+$/, '')}\n`
}

const overlay = (source, target, replacing = false) => {
  for (const entry of readdirSync(source, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue
    const from = join(entry.parentPath, entry.name)
    const to = join(target, relative(source, from))
    if (!existsSync(to)) {
      mkdirSync(dirname(to), { recursive: true })
      copyFileSync(from, to)
      continue
    }
    if (entry.name === 'package.json') writeFileSync(to, mergedPackage(read(to), read(from)))
    else if (entry.name.endsWith('.md'))
      writeFileSync(to, (replacing ? withSections : appended)(read(to), read(from)))
    else if (APPENDED.includes(entry.name)) writeFileSync(to, appended(read(to), read(from)))
    else if (replacing) copyFileSync(from, to)
    else throw new Error(`ひな形の誤り: ${relative(HERE, from)} は、すでにあるファイルに重なります`)
  }
}

const targetNames = ({ db, dockerDb, deploy, platform }) => [
  `db-${db}`,
  ...(dockerDb ? ['db-postgres-docker'] : []),
  ...{
    cloudflare: ['cloudflare', `cloudflare-${db}`],
    aws: ['server', 'server-postgres', 'aws'],
    node: ['server', ...(db === 'postgres' ? ['server-postgres'] : []), 'node', `node-${db}`],
  }[deploy],
  ...(platform ? [PLATFORM_TARGET] : []),
]

const writeEnvFile = (path, ...lines) =>
  writeFileSync(
    path,
    [`BETTER_AUTH_SECRET=${randomBytes(32).toString('base64url')}`, ...lines, ''].join('\n'),
    { mode: 0o600 },
  )

const portsOf = (target, platform) => {
  const text = read(join(target, LIMITS))
  const portOf = (name) => {
    const found = text.match(new RegExp(`export const ${name} = (\\d+)`))
    if (!found) throw new Error(`ひな形の誤り: ${LIMITS} に ${name} がありません`)
    return Number(found[1])
  }
  return {
    web: portOf('WEB_PORT'),
    api: portOf('API_PORT'),
    ...(platform && {
      platformWeb: portOf('PLATFORM_WEB_PORT'),
      platformApi: portOf('PLATFORM_API_PORT'),
    }),
  }
}

const writePlatformSecrets = (target) => {
  for (const file of ['.dev.vars', '.env.deploy'])
    writeFileSync(join(target, 'apps', 'api', file), 'PLATFORM_SECRET=\n', { mode: 0o600 })
}

const writeSecrets = ({ target, db, deploy, ports, platform }) => {
  if (platform) return writePlatformSecrets(target)
  if (deploy === 'cloudflare') {
    const api = join(target, 'apps', 'api')
    writeEnvFile(join(api, '.dev.vars'))
    writeEnvFile(join(api, '.env.deploy'), ...(db === 'postgres' ? ['DATABASE_URL='] : []))
    return
  }
  writeEnvFile(
    join(target, '.env'),
    `BETTER_AUTH_URL=http://localhost:${ports.web}`,
    ...(deploy === 'node' && db === 'postgres'
      ? [`POSTGRES_PASSWORD=${randomBytes(24).toString('hex')}`]
      : []),
  )
  if (deploy === 'aws') writeEnvFile(join(target, '.env.aws'))
}

const withVariants = (text, targets) => {
  const lines = text.split('\n')
  const kept = lines.flatMap((line) => {
    const tag = line.match(TAGGED_LINE)?.[2]
    if (tag === undefined) return [line]
    return targets.includes(tag) ? [line.replace(TAGGED_LINE, '$1')] : []
  })
  const joined = kept.join('\n')
  return kept.length === lines.length ? joined : joined.replace(/\n{3,}/g, '\n\n')
}

const scaffold = ({ target, name, deploy, db, dockerDb, expo, platform }) => {
  const targets = targetNames({ db, dockerDb, deploy, platform })
  cpSync(TEMPLATE, target, { recursive: true })
  for (const targetName of targets)
    overlay(join(TARGETS, targetName), target, targetName === PLATFORM_TARGET)
  renameSync(join(target, '_gitignore'), join(target, '.gitignore'))
  if (expo) withWebReactOfExpo(target)
  else rmSync(join(target, 'apps', 'mobile'), { recursive: true, force: true })
  if (platform) {
    for (const path of OWN_LOGIN_PATHS) rmSync(join(target, path), { recursive: true, force: true })
    const home = join(target, PLATFORM_HOME.from)
    writeFileSync(join(target, PLATFORM_HOME.to), read(home).replace(...PLATFORM_HOME.route))
    rmSync(home)
  }
  const dropped = [
    ...(expo ? [] : [MOBILE_ONLY]),
    ...(deploy === 'cloudflare' ? [] : [CLOUDFLARE_ONLY]),
    ...(platform ? [OWN_LOGIN_ONLY] : []),
  ]
  for (const entry of readdirSync(target, { recursive: true, withFileTypes: true })) {
    const path = join(entry.parentPath, entry.name)
    const parts = relative(target, path).split(sep)
    if (!entry.isFile() || parts.some((part) => LEFTOVERS.includes(part))) continue
    if (dropped.some((pattern) => pattern.test(entry.name))) {
      rmSync(path)
      continue
    }
    const text = dropped.reduce((kept, pattern) => without(path, kept, pattern), read(path))
    const named = text.replaceAll(PLACEHOLDER, name)
    const written = platform ? named.replaceAll(PLATFORM_PLACEHOLDER, platform) : named
    writeFileSync(
      path,
      path === join(target, 'README.md') ? withVariants(written, targets) : written,
    )
  }
  const ports = portsOf(target, platform)
  writeSecrets({ target, db, deploy, ports, platform })
  return ports
}

const setUpGit = (target) => {
  const git = (...args) => spawnSync('git', args, { cwd: target, encoding: 'utf8' })
  const top = git('rev-parse', '--show-toplevel')
  if (top.status === 0 && realpathSync(top.stdout.trim()) !== realpathSync(target))
    return GIT_NOTES.existing
  if (top.status !== 0) {
    const init = git('init', '-q')
    if (init.error?.code === 'ENOENT') return GIT_NOTES.missing
    if (init.status !== 0)
      return `git init に失敗しました: ${init.stderr.trim() || `終了コード ${init.status}`}`
  }
  if (git('rev-parse', '--verify', '-q', 'HEAD').status === 0) return null
  const rename = git('symbolic-ref', 'HEAD', `refs/heads/${BRANCH}`)
  return rename.status === 0
    ? null
    : `ブランチ名を ${BRANCH} にできませんでした: ${rename.stderr.trim() || `終了コード ${rename.status}`}`
}

const quoted = (path) => (/[^\w./-]/.test(path) ? `"${path}"` : path)

const enter = (target, here) => (here ? [] : [`cd ${quoted(relative(process.cwd(), target))}`])

const pnpm = (target, ...args) =>
  spawnSync('pnpm', args, { cwd: target, stdio: 'inherit', shell: process.platform === 'win32' })

const install = (target, here) => {
  console.log('依存を入れます（pnpm install）\n')
  const { error, status } = pnpm(target, 'install')
  if (error?.code === 'ENOENT') return 'missing'
  if (status !== 0)
    die(
      `pnpm install に失敗しました（終了コード ${status}）。作ったファイルは ${target} に残してあります。原因を直してから、流し直してください: ${[...enter(target, here), 'pnpm install'].join(' && ')}`,
    )
  return 'done'
}

const startDev = (target) => {
  process.on('SIGINT', () => {})
  process.exit(pnpm(target, 'dev').status ?? 1)
}

const DB_NOTES = {
  postgres:
    'DB は PostgreSQL です。手元では、何も入れずに動く PostgreSQL（PGlite）が pnpm dev と一緒に起きます。',
  docker:
    'DB は PostgreSQL です。手元では、Docker の PostgreSQL（compose.dev.yaml）が pnpm dev と一緒に起きます（Docker が要ります）。',
  sqlite: { cloudflare: 'DB は SQLite（D1）です。', node: 'DB は SQLite（libSQL）です。' },
}

const openNote = (deploy, { web, api }) =>
  deploy === 'cloudflare'
    ? `画面は http://localhost:${web} 、サーバは http://localhost:${api}/api/hello で開きます。`
    : `画面も API も http://localhost:${web} で開きます（API の確認は http://localhost:${web}/api/hello）。`

const SECRET_NOTES = {
  cloudflare: [
    '手元用の秘密を apps/api/.dev.vars に作りました（git には入りません）。',
    '公開用の秘密を apps/api/.env.deploy に作りました（git には入りません）。',
  ],
  platform: [
    '手元用の秘密のファイル apps/api/.dev.vars と、公開用の apps/api/.env.deploy を作りました（git には入りません）。どちらも PLATFORM_SECRET は空です。プラットフォームの側と同じ値を書きます。',
  ],
  aws: [
    '手元用の秘密を .env に作りました（git には入りません）。',
    'AWS 用の秘密を .env.aws に作りました（git には入りません）。',
  ],
  node: ['手元用の秘密を .env に作りました（git には入りません）。'],
}

const deployNotes = (deploy, db) =>
  ({
    cloudflare: [
      'Cloudflare に公開するには pnpm deploy:cf を実行します。手順は README.md の「Cloudflare に公開する」にあります。',
      db === 'postgres'
        ? '先に apps/api/.env.deploy の DATABASE_URL に、公開先の PostgreSQL の接続文字列を書きます。'
        : null,
    ],
    aws: [
      'AWS の手元（Floci）で試すには、Docker を動かして pnpm deploy:aws:local を実行します。',
      'AWS に公開するには pnpm deploy:aws を実行します。DB（RDS の PostgreSQL）も一緒にできます。手順は README.md の「AWS に公開する」にあります。',
    ],
    node: [
      'Node.js のサーバで公開するには、pnpm build:node のあと pnpm start を実行します。手順は README.md の「Node.js のサーバで公開する」にあります。',
    ],
  })[deploy]

const platformNote = (platform, { platformWeb, platformApi }) =>
  `ログインは、プラットフォーム（${platform}）が持ちます。手元では、プラットフォームも起こしておきます（画面 http://localhost:${platformWeb}・サーバ http://localhost:${platformApi}）。手順は README.md の「ログインを設定する」にあります。`

const summary = ({
  target,
  name,
  here,
  deploy,
  db,
  dockerDb,
  expo,
  platform,
  installed,
  gitNote,
  ports,
}) => {
  const steps = [
    ...enter(target, here),
    ...(installed === 'done' ? [] : ['pnpm install']),
    'pnpm dev',
  ]
  return [
    `できました: ${target}${expo ? '' : '（スマホアプリなし）'}`,
    basename(target) === name
      ? null
      : `アプリの名前は「${name}」にしました（フォルダの名前「${basename(target)}」のままでは、アプリの名前に使えないため）。`,
    '',
    '次に:',
    ...steps.map((step) => `  ${step}`),
    '',
    openNote(deploy, ports),
    expo ? 'スマホアプリ（Expo）は別のターミナルで pnpm dev:mobile を実行します。' : null,
    dockerDb ? DB_NOTES.docker : db === 'sqlite' ? DB_NOTES.sqlite[deploy] : DB_NOTES.postgres,
    'DB の中身は pnpm db:studio で見られます。',
    ...SECRET_NOTES[platform ? 'platform' : deploy],
    ...deployNotes(deploy, db),
    platform ? platformNote(platform, ports) : null,
    installed === 'missing' ? PNPM_NOTE : null,
    gitNote,
    '',
    `Done. Next: ${steps.join(' && ')} — see README.md to deploy.`,
    '',
  ]
    .filter((line) => line !== null)
    .join('\n')
}

const args = readArgs()
if (args.values.help) {
  console.log(USAGE)
  process.exit(0)
}
if (args.values.db !== undefined && !DBS.includes(args.values.db))
  die(`--db には ${DBS.join(' か ')} を指定してください（${args.values.db}）\n\n${USAGE}`)
if (args.values.deploy !== undefined && !DEPLOYS.includes(args.values.deploy))
  die(
    `--deploy には ${DEPLOYS.join('・')} のどれかを指定してください（${args.values.deploy}）\n\n${USAGE}`,
  )
for (const [applies, reason] of POSTGRES_ONLY)
  if (applies(args.values) && args.values.db === 'sqlite')
    die(`${reason}。--db sqlite とは一緒に使えません\n\n${USAGE}`)
const { platform } = args.values
if (platform !== undefined) {
  if (!PLATFORM_NAME.test(platform) || platform.length > PLATFORM_NAME_MAX)
    die(
      `--platform には、プラットフォームの Worker の名前の頭（小文字の英数字とハイフン。${PLATFORM_NAME_MAX} 字まで）を指定してください（${platform}）\n\n${USAGE}`,
    )
  for (const [applies, option] of PLATFORM_ONLY)
    if (applies(args.values))
      die(
        `--platform は、Cloudflare + SQLite・スマホアプリなしでだけ使えます（Worker どうしを binding でつなぐため）。${option(args.values)} とは一緒に使えません\n\n${USAGE}`,
      )
}
if (args.positionals.length > 1)
  die(
    `フォルダは 1 つだけ指定してください（${args.positionals.join(' ')}）。名前に空白があるときは引用符で囲みます\n\n${USAGE}`,
  )

const interactive = Boolean(process.stdin.isTTY) && !args.values.yes
const { dir, deploy, db, dockerDb, expo } = await answers(args, interactive)
const target = resolve(dir)
const here = isHere(target)
const name = projectName(target)

const ports = scaffold({ target, name, deploy, db, dockerDb, expo, platform })
const gitNote = setUpGit(target)
const installed =
  args.values.install === false || gitNote === GIT_NOTES.missing ? 'skipped' : install(target, here)
console.log(
  summary({ target, name, here, deploy, db, dockerDb, expo, platform, installed, gitNote, ports }),
)
if (installed === 'done' && interactive && (await askStart())) startDev(target)
