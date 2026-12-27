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
import {
  JOINERS,
  LANGUAGES,
  LANGUAGE_QUESTION,
  MESSAGES,
  format,
  languageOfArgv,
  languageOfLocale,
  sortedTable,
  translated,
} from './language.mjs'

const NODE_MAJOR = 26

let lang = languageOfArgv(process.argv.slice(2)) ?? languageOfLocale()

const say = (key, params) => format(MESSAGES[lang][key], params)

const die = (message) => {
  console.error(message)
  process.exit(1)
}

if (Number(process.versions.node.split('.')[0]) < NODE_MAJOR)
  die(say('nodeTooOld', { major: NODE_MAJOR, current: process.version }))

if (process.argv[2] === 'g') {
  const { generate } = await import('./generate/index.mjs')
  process.exit(generate(process.argv.slice(3), lang))
}

const { parseArgs } = await import('node:util')
const { cancel, confirm, intro, isCancel, log, outro, select, text } =
  await import('@clack/prompts')

const HERE = dirname(fileURLToPath(import.meta.url))
const PACKAGE = JSON.parse(readFileSync(join(HERE, 'package.json'), 'utf8'))
const TEMPLATE = join(HERE, 'template')
const TARGETS = join(HERE, 'targets')
const PLACEHOLDER = 'my-app'
const PLATFORM_PLACEHOLDER = 'my-platform'
const PLATFORM_TARGET = 'platform'
const BRANCH = 'main'
const LIMITS = join('apps', 'api', 'src', 'limits.ts')
const VARIANT_FILES = ['README.md', join('docs', 'rules.md'), join('docs', 'playbook.md')]
const AWS_SECRET = 'TF_VAR_better_auth_secret'
const MOBILE_ONLY = /\bexpo\b|mobile/i
const CLOUDFLARE_ONLY = /cloudflare|workerd|wrangler|\bcf\b/i
const OWN_LOGIN_ONLY =
  /better-auth|BETTER_AUTH|GOOGLE_CLIENT|GITHUB_CLIENT|\/api\/auth\/|scrypt|login-form|password-input|PasswordInput|clearRpcCache|e2e[:/-]/i
const OWN_LOGIN_PATHS = [
  'apps/api/src/auth.ts',
  'apps/api/src/db/schema/auth.ts',
  'apps/api/src/routes/signInOptions.ts',
  'apps/web/src/lib/auth-client.ts',
  'apps/web/src/routes/login.tsx',
  'packages/rpc/src/features/signIn',
  'packages/rpc/src/features/signInOptions',
  'e2e',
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
const MERGED_FIELDS = ['scripts', 'dependencies', 'devDependencies', 'exports']
const SORTED_FIELDS = ['dependencies', 'devDependencies']
const REPLACEABLE = {
  aws: [join('apps', 'api', 'src', 'routes', 'notes.ts'), join('.github', 'workflows', 'ci.yml')],
}
const DEPLOYS = ['cloudflare', 'aws', 'node']
const DBS = ['postgres', 'sqlite']
const ENGLISH_DOC = /\.en\.md$/
const JAPANESE_LOCALES = join('packages', 'i18n', 'src', 'locales', 'ja')
const deployChoice = (value) =>
  ({
    cloudflare: { label: 'Cloudflare', hint: say('deployCloudflareHint') },
    aws: { label: 'AWS', hint: say('deployAwsHint') },
    node: { label: say('deployNodeLabel'), hint: say('deployNodeHint') },
  })[value]
const dbChoices = (deploy) =>
  ({
    cloudflare: [
      { value: 'postgres', label: 'PostgreSQL', hint: say('dbPostgresCloudflareHint') },
      { value: 'sqlite', label: 'SQLite', hint: say('dbSqliteCloudflareHint') },
    ],
    node: [
      { value: 'postgres', label: 'PostgreSQL', hint: say('dbPostgresNodeHint') },
      { value: 'sqlite', label: 'SQLite', hint: say('dbSqliteNodeHint') },
    ],
  })[deploy]
const POSTGRES_ONLY = [
  [({ deploy }) => deploy === 'aws', 'postgresOnlyAws'],
  [(values) => values['docker-db'], 'postgresOnlyDockerDb'],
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
  lang: { type: 'string' },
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
const gitNotes = () => ({ existing: say('gitExisting'), missing: say('gitMissing') })

const read = (path) => readFileSync(path, 'utf8')

const argsMessage = ({ code, message }) => {
  const name = message.match(/'(?:-\w, )?(--?[\w-]+)/)?.[1]
  if (name === undefined) return message
  if (code === 'ERR_PARSE_ARGS_UNKNOWN_OPTION')
    return name in RENAMED_OPTIONS
      ? say('optionRenamed', { name, renamed: RENAMED_OPTIONS[name] })
      : say('optionUnknown', { name })
  if (code === 'ERR_PARSE_ARGS_INVALID_OPTION_VALUE')
    return say(OPTIONS[name.slice(2)]?.type === 'boolean' ? 'optionNoValue' : 'optionNeedsValue', {
      name,
    })
  return message
}

const withUsage = (message) => `${message}\n\n${say('usage')}`

const readArgs = () => {
  try {
    return parseArgs({ allowPositionals: true, allowNegative: true, options: OPTIONS })
  } catch (error) {
    return die(withUsage(argsMessage(error)))
  }
}

const chosen = (answer) => {
  if (!isCancel(answer)) return answer
  cancel(say('cancelled'))
  return process.exit(1)
}

const yesNo = () => ({ initialValue: true, active: say('yes'), inactive: say('no') })

const askStart = async () =>
  (await confirm({ ...yesNo(), message: say('askStart'), withGuide: false })) === true

const askLanguage = async () =>
  chosen(await select({ ...LANGUAGE_QUESTION, initialValue: lang, showInstructions: false }))

const nameOf = (typed) => typed?.trim() || PLACEHOLDER

const askDir = async () =>
  nameOf(
    chosen(
      await text({
        message: say('askDir'),
        placeholder: PLACEHOLDER,
        defaultValue: PLACEHOLDER,
        validate: (typed) => folderProblem(resolve(nameOf(typed))),
      }),
    ),
  )

const askDeploy = async (db) =>
  chosen(
    await select({
      message: say('askDeploy'),
      options: DEPLOYS.map((value) => {
        const { label, hint } = deployChoice(value)
        return value === 'aws' && db === 'sqlite'
          ? { value, label, hint: say('awsNeedsPostgres'), disabled: true }
          : { value, label, hint }
      }),
      showInstructions: false,
    }),
  )

const askDb = async (deploy) =>
  chosen(
    await select({
      message: say('askDb'),
      options: dbChoices(deploy),
      showInstructions: false,
    }),
  )

const askDockerDb = async () =>
  chosen(
    await select({
      message: say('askDockerDb'),
      options: [
        { value: false, label: 'PGlite', hint: say('dockerDbPgliteHint') },
        { value: true, label: 'Docker', hint: say('dockerDbDockerHint') },
      ],
      showInstructions: false,
    }),
  )

const choosesLocalDb = ({ db, deploy }) => db === 'postgres' && deploy !== 'aws'

const decideDb = async (values, deploy) => {
  if (values.db !== undefined) return values.db
  if (deploy === 'aws') {
    log.info(say('dbIsRds'))
    return 'postgres'
  }
  if (values['docker-db']) {
    log.info(say('dbIsPostgresForDockerDb'))
    return 'postgres'
  }
  return askDb(deploy)
}

const localDb = ({ deploy, dockerDb }) => {
  if (deploy === 'aws') return 'Floci RDS'
  return dockerDb ? 'Docker' : 'PGlite'
}

const choiceLine = ({ deploy, db, dockerDb, expo, platform }) =>
  [
    say('choiceDeploy', { label: deployChoice(deploy).label }),
    db === 'postgres'
      ? say('choiceDbPostgres', { local: localDb({ deploy, dockerDb }) })
      : say('choiceDbSqlite'),
    say('choiceMobile', { state: say(expo ? 'choiceMobileYes' : 'choiceMobileNo') }),
    ...(platform ? [say('choicePlatform', { platform })] : []),
  ].join(JOINERS[lang].choices)

const PLATFORM_CHOICES = { deploy: 'cloudflare', db: 'sqlite', dockerDb: false, expo: false }

const askChoices = async (values) => {
  const deploy = values.deploy ?? (await askDeploy(values.db))
  const db = await decideDb(values, deploy)
  const dockerDb = values['docker-db'] ?? (choosesLocalDb({ db, deploy }) && (await askDockerDb()))
  const expo = values.expo ?? chosen(await confirm({ ...yesNo(), message: say('askExpo') }))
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
  if (interactive && values.lang === undefined) lang = await askLanguage()
  const dir = named || (interactive ? await askDir() : PLACEHOLDER)
  const problem = folderProblem(resolve(dir))
  if (problem) die(problem)
  const result = { dir, platform: values.platform, ...(await choicesOf(values, interactive)) }
  if (interactive) {
    log.info(choiceLine(result))
    outro(say('outro'))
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
  [isPersonal, (target) => say('folderPersonal', { target })],
  [isFile, (target) => say('folderIsFile', { target })],
  [
    (target) => !isEmpty(target),
    (target) => say(isHere(target) ? 'folderHereNotEmpty' : 'folderNotEmpty', { target }),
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

const withGenerator = (target) => {
  const path = join(target, 'package.json')
  const pkg = JSON.parse(read(path))
  pkg.scripts.g = `${PACKAGE.name} g --lang ${lang}`
  pkg.devDependencies = sortedKeys({ ...pkg.devDependencies, [PACKAGE.name]: PACKAGE.version })
  writeFileSync(path, `${JSON.stringify(pkg, null, 2)}\n`)
}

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

const overlay = (source, target, replacing = false, replaceable = []) => {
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
    else if (replacing || replaceable.includes(relative(source, from))) copyFileSync(from, to)
    else throw new Error(say('templateConflict', { path: relative(HERE, from) }))
  }
}

const targetNames = ({ db, dockerDb, deploy, platform }) => [
  `db-${db}`,
  ...(choosesLocalDb({ db, deploy }) ? ['db-postgres-pglite'] : []),
  ...(dockerDb ? ['db-postgres-docker'] : []),
  ...{
    cloudflare: ['cloudflare', `cloudflare-${db}`],
    aws: ['server', 'server-postgres', 'aws'],
    node: ['server', ...(db === 'postgres' ? ['server-postgres'] : []), 'node', `node-${db}`],
  }[deploy],
  ...(platform ? [PLATFORM_TARGET] : []),
]

const writeSecretFile = (path, name, ...lines) =>
  writeFileSync(
    path,
    [`${name}=${randomBytes(32).toString('base64url')}`, ...lines, ''].join('\n'),
    { mode: 0o600 },
  )

const writeEnvFile = (path, ...lines) => writeSecretFile(path, 'BETTER_AUTH_SECRET', ...lines)

const portsOf = (target, platform) => {
  const text = read(join(target, LIMITS))
  const portOf = (name) => {
    const found = text.match(new RegExp(`export const ${name} = (\\d+)`))
    if (!found) throw new Error(say('templateMissingPort', { limits: LIMITS, name }))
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
  if (deploy === 'aws') {
    writeSecretFile(join(target, '.env.aws'), AWS_SECRET, 'TF_STATE_BUCKET=', 'AWS_REGION=')
    writeSecretFile(join(target, '.env.aws.local'), AWS_SECRET)
  }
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

const settleDocs = (target) => {
  for (const entry of readdirSync(target, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !ENGLISH_DOC.test(entry.name)) continue
    const english = join(entry.parentPath, entry.name)
    if (lang === 'en')
      renameSync(english, join(entry.parentPath, entry.name.replace(ENGLISH_DOC, '.md')))
    else rmSync(english)
  }
}

const keepsJapanese = (path) => path.endsWith('.md') || path.includes(JAPANESE_LOCALES)

const scaffold = ({ target, name, deploy, db, dockerDb, expo, platform }) => {
  const targets = targetNames({ db, dockerDb, deploy, platform })
  const table = lang === 'en' ? sortedTable(JSON.parse(read(join(HERE, 'translations.json')))) : []
  cpSync(TEMPLATE, target, { recursive: true })
  for (const targetName of targets)
    overlay(
      join(TARGETS, targetName),
      target,
      targetName === PLATFORM_TARGET,
      REPLACEABLE[targetName],
    )
  settleDocs(target)
  renameSync(join(target, '_gitignore'), join(target, '.gitignore'))
  if (expo) withWebReactOfExpo(target)
  else rmSync(join(target, 'apps', 'mobile'), { recursive: true, force: true })
  withGenerator(target)
  if (platform) {
    for (const path of OWN_LOGIN_PATHS) rmSync(join(target, path), { recursive: true, force: true })
    const api = join(target, 'apps', 'api', 'package.json')
    const pkg = JSON.parse(read(api))
    delete pkg.exports?.['./auth']
    writeFileSync(api, `${JSON.stringify(pkg, null, 2)}\n`)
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
    const localized = keepsJapanese(path) ? text : translated(text, table)
    const named = localized.replaceAll(PLACEHOLDER, name)
    const written = platform ? named.replaceAll(PLATFORM_PLACEHOLDER, platform) : named
    const variant = VARIANT_FILES.some((file) => path === join(target, file))
    writeFileSync(path, variant ? withVariants(written, targets) : written)
  }
  const ports = portsOf(target, platform)
  writeSecrets({ target, db, deploy, ports, platform })
  return ports
}

const setUpGit = (target) => {
  const git = (...args) => spawnSync('git', args, { cwd: target, encoding: 'utf8' })
  const detail = ({ stderr, status }) => stderr.trim() || say('exitCode', { status })
  const top = git('rev-parse', '--show-toplevel')
  if (top.status === 0 && realpathSync(top.stdout.trim()) !== realpathSync(target))
    return gitNotes().existing
  if (top.status !== 0) {
    const init = git('init', '-q')
    if (init.error?.code === 'ENOENT') return gitNotes().missing
    if (init.status !== 0) return say('gitInitFailed', { detail: detail(init) })
  }
  if (git('rev-parse', '--verify', '-q', 'HEAD').status === 0) return null
  const rename = git('symbolic-ref', 'HEAD', `refs/heads/${BRANCH}`)
  return rename.status === 0
    ? null
    : say('gitBranchFailed', { branch: BRANCH, detail: detail(rename) })
}

const quoted = (path) => (/[^\w./-]/.test(path) ? `"${path}"` : path)

const enter = (target, here) => (here ? [] : [`cd ${quoted(relative(process.cwd(), target))}`])

const pnpm = (target, ...args) =>
  spawnSync('pnpm', args, { cwd: target, stdio: 'inherit', shell: process.platform === 'win32' })

const install = (target, here) => {
  console.log(say('installing'))
  const { error, status } = pnpm(target, 'install')
  if (error?.code === 'ENOENT') return 'missing'
  if (status !== 0)
    die(
      say('installFailed', {
        status,
        target,
        command: [...enter(target, here), 'pnpm install'].join(' && '),
      }),
    )
  return 'done'
}

const startDev = (target) => {
  process.on('SIGINT', () => {})
  process.exit(pnpm(target, 'dev').status ?? 1)
}

const dbNote = (db, dockerDb, deploy) => {
  if (deploy === 'aws') return say('dbFloci')
  if (db === 'postgres') return say(dockerDb ? 'dbDocker' : 'dbPostgres')
  return say(deploy === 'cloudflare' ? 'dbSqliteD1' : 'dbSqliteLibsql')
}

const openNote = (deploy, { web, api }) =>
  deploy === 'cloudflare' ? say('openCloudflare', { web, api }) : say('openServer', { web })

const secretNotes = (deploy, platform) =>
  ({
    cloudflare: [say('secretCloudflareLocal'), say('secretCloudflareDeploy')],
    platform: [say('secretPlatform')],
    aws: [say('secretLocalEnv'), say('secretAws')],
    node: [say('secretLocalEnv')],
  })[platform ? 'platform' : deploy]

const deployNotes = (deploy, db) =>
  ({
    cloudflare: [
      say('deployCloudflare'),
      db === 'postgres' ? say('deployCloudflareDatabaseUrl') : null,
    ],
    aws: [say('deployAwsLocal'), say('deployAws')],
    node: [say('deployNode')],
  })[deploy]

const platformNote = (platform, { platformWeb, platformApi }) =>
  say('platformNote', { platform, platformWeb, platformApi })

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
    say('created', { target, withoutMobile: expo ? '' : say('withoutMobile') }),
    basename(target) === name ? null : say('renamedApp', { name, folder: basename(target) }),
    '',
    say('next'),
    ...steps.map((step) => `  ${step}`),
    '',
    openNote(deploy, ports),
    expo ? say('mobileHint') : null,
    dbNote(db, dockerDb, deploy),
    say('dbStudio'),
    ...secretNotes(deploy, platform),
    ...deployNotes(deploy, db),
    say('deployReady'),
    say('planNext'),
    platform ? platformNote(platform, ports) : null,
    installed === 'missing' ? say('pnpmMissing') : null,
    gitNote,
    '',
  ]
    .filter((line) => line !== null)
    .join('\n')
}

const args = readArgs()
if (args.values.lang !== undefined && !LANGUAGES.includes(args.values.lang))
  die(withUsage(say('badLang', { value: args.values.lang })))
if (args.values.lang !== undefined) lang = args.values.lang
if (args.values.help) {
  console.log(say('usage'))
  process.exit(0)
}
if (args.values.db !== undefined && !DBS.includes(args.values.db))
  die(withUsage(say('badDb', { choices: DBS.join(JOINERS[lang].or), value: args.values.db })))
if (args.values.deploy !== undefined && !DEPLOYS.includes(args.values.deploy))
  die(
    withUsage(
      say('badDeploy', { choices: DEPLOYS.join(JOINERS[lang].any), value: args.values.deploy }),
    ),
  )
for (const [applies, reason] of POSTGRES_ONLY)
  if (applies(args.values) && args.values.db === 'sqlite')
    die(withUsage(say('postgresOnly', { reason: say(reason) })))
if (args.values.deploy === 'aws' && args.values['docker-db']) die(withUsage(say('awsDockerDb')))
const { platform } = args.values
if (platform !== undefined) {
  if (!PLATFORM_NAME.test(platform) || platform.length > PLATFORM_NAME_MAX)
    die(withUsage(say('badPlatformName', { max: PLATFORM_NAME_MAX, value: platform })))
  for (const [applies, option] of PLATFORM_ONLY)
    if (applies(args.values)) die(withUsage(say('platformOnly', { option: option(args.values) })))
}
if (args.positionals.length > 1)
  die(withUsage(say('tooManyFolders', { list: args.positionals.join(' ') })))

const interactive = Boolean(process.stdin.isTTY) && !args.values.yes
const { dir, deploy, db, dockerDb, expo } = await answers(args, interactive)
const target = resolve(dir)
const here = isHere(target)
const name = projectName(target)

const ports = scaffold({ target, name, deploy, db, dockerDb, expo, platform })
const gitNote = setUpGit(target)
const installed =
  args.values.install === false || gitNote === gitNotes().missing
    ? 'skipped'
    : install(target, here)
console.log(
  summary({ target, name, here, deploy, db, dockerDb, expo, platform, installed, gitNote, ports }),
)
if (installed === 'done' && interactive && (await askStart())) startDev(target)
