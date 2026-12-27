import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, delimiter, dirname, join, relative, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import * as prettier from 'prettier'
import ts from 'typescript'
import { LANGUAGES, MESSAGES, format, sortedTable, translated } from './language.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const PACKAGE_FIELDS = ['scripts', 'dependencies', 'devDependencies']
const SECRET_FILES = ['.dev.vars', '.env', '.env.aws', '.env.aws.local', '.env.deploy']
const APPENDED_FILES = ['.gitignore', '.dockerignore', '.env.example', '.prettierignore']
const LOCAL_D1_ID = '00000000-0000-4000-8000-000000000000'
const ID_LIKE = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b|\b[0-9a-f]{32}\b/i
const DB_WORDS = { postgres: /sqlite|libsql|\bd1\b/i, sqlite: /postgres|pglite|hyperdrive/i }
const OWN_DB_WORDS = { postgres: /postgres/i, sqlite: /sqlite/i }
const DB_NOTES = { postgres: 'PostgreSQL', sqlite: 'SQLite' }
const MOBILE_ONLY = /\bexpo\b|mobile/i
const CLOUDFLARE_ONLY = /cloudflare|workerd|wrangler|\bcf\b/i
const NOT_CLOUDFLARE =
  /cloudflare|workerd|wrangler|hyperdrive|miniflare|dev\.vars|workers\.dev|\bcf\b|\bd1\b/i
const CLOUDFLARE_PACKAGES = ['cf', '@cloudflare/vite-plugin']
const TELEMETRY_VARIABLES = ['CF_SEND_TELEMETRY', 'DO_NOT_TRACK']
const OWN_LOGIN_PATHS = [
  'apps/api/src/auth.ts',
  'apps/api/src/db/schema/auth.ts',
  'apps/api/src/routes/signInOptions.ts',
  'apps/web/src/components/login-form.tsx',
  'apps/web/src/components/password-input.tsx',
  'apps/web/src/lib/auth-client.ts',
  'apps/web/src/routes/login.tsx',
  'packages/rpc/src/features/signIn',
  'packages/rpc/src/features/signInOptions',
  'e2e',
]
const PLATFORM_MOVED_HOME = 'apps/web/src/routes/_app/index.tsx'
const OWN_LOGIN_ONLY =
  /better-auth|BETTER_AUTH|GOOGLE_CLIENT|GITHUB_CLIENT|\/api\/auth\/|scrypt|login-form|password-input|PasswordInput|clearRpcCache|e2e[:/-]/i
const PLATFORM_SOURCES = [
  'template',
  'targets/db-sqlite',
  'targets/cloudflare',
  'targets/cloudflare-sqlite',
]
const PLATFORM_DROPPED_LINES = {
  'packages/rpc/src/query.tsx': 'export const clearRpcCache = () => queryClient.clear()',
  'pnpm-workspace.yaml': "  - 'e2e/*'",
  'eslint.config.mjs': "    'PasswordInput',",
  'tools/deploy-ready/cloudflare.json': [
    '    "names": ["BETTER_AUTH_SECRET"],',
    `    "command": "sed -n 's/^BETTER_AUTH_SECRET=//p' apps/api/.env.deploy | gh secret set BETTER_AUTH_SECRET",`,
  ],
}
const OWN_LOGIN_WORDS =
  /better-auth|BETTER_AUTH|GOOGLE_CLIENT|GITHUB_CLIENT|\/api\/auth\/|scrypt|login-form|password-input|PasswordInput|clearRpcCache|authClient|AUTH_DB_PROVIDER|\brate_limit\b|e2e[:/-]/i
const PLATFORM_NAMES = ['acme', 'a', 'b'.repeat(40)]
const DB_WORDS_EXEMPT = ['README.md', 'rules.md']
const AGENTS_MAX_CHARS = { ja: 800, en: 1500 }
const RULES = 'docs/rules.md'
const FORMATTED_FILES = /\.(md|jsonc?|m?js|ya?ml|tsx?)$/
const EDGE_NAMES = ['a', '9'.repeat(40)]
const PLUGIN_OPTIONS = ['plugins', 'tailwindStylesheet', 'tailwindFunctions']
const RANDOM_VALUES = {
  BETTER_AUTH_SECRET: /^[\w-]{43}$/,
  TF_VAR_better_auth_secret: /^[\w-]{43}$/,
  POSTGRES_PASSWORD: /^[0-9a-f]{32,}$/,
}
const BUILTIN_PNPM = ['install', 'exec', 'dlx', 'add', 'run', 'i', 'remove', 'update', 'create']
const SOURCES = ['template', 'targets'].map((dir) => join(HERE, dir))
const ENGLISH_DOC = /\.en\.md$/
const JAPANESE = /[\u3000-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uff00-\uffef]/
const JAPANESE_LOCALES = 'packages/i18n/src/locales/ja/'
const LIMITS = 'apps/api/src/limits.ts'
const FIXTURE_GENERATOR = { name: 'create-hono-tanstack-start', version: '1.2.3' }
const COMMIT_IDENTITY = ['user.name=t', 'user.email=t@example.com', 'commit.gpgsign=false'].flatMap(
  (setting) => ['-c', setting],
)
const NODE_MAJOR = readFileSync(join(HERE, 'index.mjs'), 'utf8').match(
  /^const NODE_MAJOR = (\d+)$/m,
)[1]
const TAGGED_LINE = /^(- )?\[([a-z-]+)\] /
const TEMPLATE_LIMITS = readFileSync(join(HERE, 'template', LIMITS), 'utf8')
const PORTS = Object.fromEntries(
  [...TEMPLATE_LIMITS.matchAll(/export const (WEB|API)_PORT = (\d+)/g)].map(([, name, value]) => [
    name.toLowerCase(),
    Number(value),
  ]),
)
const PREVIEW_OFFSET = Number(
  TEMPLATE_LIMITS.match(/export const CLOUDFLARE_PREVIEW_PORT = WEB_PORT \+ (\d+)/)[1],
)
const PORT_LITERAL = new RegExp(
  `\\b(${[...Object.values(PORTS), PREVIEW_OFFSET, PORTS.web + PREVIEW_OFFSET].join('|')})\\b`,
)
const PLATFORM_PORTS = Object.fromEntries(
  [
    ...readFileSync(join(HERE, 'targets/platform', LIMITS), 'utf8').matchAll(
      /export const PLATFORM_(WEB|API)_PORT = (\d+)/g,
    ),
  ].map(([, name, value]) => [name.toLowerCase(), Number(value)]),
)
const PLATFORM_PORT_LITERAL = new RegExp(`\\b(${Object.values(PLATFORM_PORTS).join('|')})\\b`)
const PORT_EXEMPT =
  /(^|\/)(Dockerfile|compose\.ya?ml|\.env\.example|snapshot\.json|routeTree\.gen\.ts)$|\.md$/
const MOBILE_FILES = [
  'App.tsx',
  'app.json',
  'metro.config.js',
  'lib/auth-client.ts',
  'components/app-header.tsx',
  'components/login-form.tsx',
  'components/notes.tsx',
]
const COMMON_FILES = [
  '.gitignore',
  '.prettierignore',
  'docs/playbook.md',
  'apps/api/src/log.ts',
  'apps/api/src/routes/health.ts',
  'apps/api/src/scope.ts',
  'apps/web/src/routeTree.gen.ts',
  'packages/i18n/src/locales/en/home.ts',
  'tools/deploy-ready.mjs',
]
const DEPLOY_FILES = {
  cloudflare: [
    'deploy.cf.mjs',
    '.github/workflows/deploy.yml',
    'apps/api/deploy.mjs',
    'tools/run.mjs',
    'tools/deploy-ready',
    'apps/api/cloudflare.config.ts',
    'apps/api/src/worker.ts',
    'apps/web/cloudflare.config.ts',
  ],
  aws: [
    'apps/server',
    'apps/api/src/dev.ts',
    'apps/api/src/jobs',
    'compose.aws.yaml',
    'infra',
    '.github/workflows/deploy.yml',
    'tools/aws-local.mjs',
    'tools/aws-deploy.mjs',
    'tools/run.mjs',
    'tools/deploy-ready',
    'e2e/aws',
  ],
  node: ['apps/server', 'apps/api/src/dev.ts'],
}
const DEPLOY_SCRIPTS = {
  cloudflare: ['deploy:cf'],
  aws: ['deploy:aws', 'deploy:aws:local', 'tf:local', 'aws:local', 'e2e:aws', 'destroy:aws:local'],
  node: ['build:node', 'start'],
}
const DEPLOY_SECTIONS = {
  cloudflare: 'Cloudflare に公開する',
  aws: 'AWS に公開する',
  node: 'Node.js のサーバで公開する',
}
const ROOT_SCRIPTS = [
  'dev',
  'dev:api',
  'dev:web',
  'db:generate',
  'db:studio',
  'build',
  'typecheck',
  'check',
  'check:routes',
  'routes',
  'score',
  'deploy:ready',
  'lint',
  'lint:fix',
  'format',
  'format:check',
  'prepare',
]
const API_SCRIPTS = ['dev', 'typecheck', 'db:generate', 'db:studio']
const WEB_SCRIPTS = ['dev', 'build', 'typecheck']
const COMBOS = [
  ['cloudflare', 'postgres', false],
  ['cloudflare', 'postgres', true],
  ['cloudflare', 'sqlite', false],
  ['aws', 'postgres', false],
  ['node', 'postgres', false],
  ['node', 'postgres', true],
  ['node', 'sqlite', false],
].map(([deploy, db, dockerDb]) => ({
  name: `${deploy}-${db}${dockerDb ? '-docker' : ''}`,
  deploy,
  db,
  dockerDb,
}))
const PLATFORM_COMBO = {
  name: 'cloudflare-sqlite-platform',
  deploy: 'cloudflare',
  db: 'sqlite',
  dockerDb: false,
  platform: 'acme',
}
const TARGET_COMBOS = [...COMBOS, PLATFORM_COMBO]
const root = mkdtempSync(join(realpathSync(tmpdir()), 'create-app-'))
const published = join(root, 'published')
const fakeBin = join(root, 'fake-bin')
const bareBin = join(root, 'bare-bin')
const pnpmLog = join(root, 'pnpm-calls.log')
const env = {
  ...process.env,
  GIT_CEILING_DIRECTORIES: dirname(root),
  GIT_CONFIG_COUNT: '1',
  GIT_CONFIG_KEY_0: 'init.defaultBranch',
  GIT_CONFIG_VALUE_0: 'master',
  PATH: [fakeBin, process.env.PATH].join(delimiter),
  LC_ALL: 'ja_JP.UTF-8',
  FAKE_PNPM_LOG: pnpmLog,
  FAKE_PNPM_EXIT: '99',
}
for (const key of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE']) delete env[key]
const secrets = []
const syntaxChecked = new Set()

const readText = (...path) => readFileSync(join(...path), 'utf8')
const readJson = (...path) => JSON.parse(readText(...path))
const textOf = (files) => files.map((file) => readText(file)).join('\n')
const envOf = (...path) =>
  Object.fromEntries(
    readText(...path)
      .trim()
      .split('\n')
      .map((line) => line.split('=')),
  )

const filesOf = (dir) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .filter((path) => !relative(dir, path).split(sep).includes('.git'))

const snapshot = (dir) =>
  Object.fromEntries(filesOf(dir).map((path) => [relative(dir, path), readFileSync(path, 'utf8')]))

const runWith = (extraEnv, cwd, ...args) =>
  spawnSync(process.execPath, [join(published, 'index.mjs'), ...args], {
    cwd,
    env: { ...env, ...extraEnv },
    encoding: 'utf8',
  })

const run = (cwd, ...args) => runWith({}, cwd, ...args)

const create = (cwd, ...args) => {
  const result = run(cwd, ...args, '--yes', '--no-install')
  assert.equal(result.status, 0, result.stderr)
  return result.stdout
}

const branchOf = (dir) =>
  execFileSync('git', ['symbolic-ref', '--short', 'HEAD'], {
    cwd: dir,
    env,
    encoding: 'utf8',
  }).trim()

const pnpmCalls = () => (existsSync(pnpmLog) ? readText(pnpmLog).trim().split('\n') : [])

const runLogged = (extraEnv, cwd, ...args) => {
  rmSync(pnpmLog, { force: true })
  const result = runWith({ FAKE_PNPM_EXIT: '0', ...extraEnv }, cwd, ...args)
  return { result, calls: pnpmCalls() }
}

const writeCommand = (dir, name, lines) => {
  mkdirSync(dir)
  writeFileSync(join(dir, name), ['#!/bin/sh', ...lines, ''].join('\n'), { mode: 0o755 })
}

const workdir = (name) => {
  const dir = join(root, name)
  mkdirSync(dir)
  return dir
}

const publishArgs = ({ deploy, db, dockerDb }, joined) => [
  ...(joined ? [`--deploy=${deploy}`, `--db=${db}`] : ['--deploy', deploy, '--db', db]),
  ...(dockerDb ? ['--docker-db'] : []),
]

const isPackageJson = (file) => basename(file) === 'package.json'
const isMigrationSnapshot = (file) => basename(file) === 'snapshot.json'

const isAppended = (path) => path.endsWith('.md') || APPENDED_FILES.includes(basename(path))

const chosenTargets = ({ deploy, db, dockerDb, platform }) => {
  const own =
    deploy === 'cloudflare'
      ? ['cloudflare', `cloudflare-${db}`]
      : [
          'server',
          ...(db === 'postgres' ? ['server-postgres'] : []),
          ...(deploy === 'aws' ? ['aws'] : ['node', `node-${db}`]),
        ]
  return [
    `db-${db}`,
    ...(db === 'postgres' && deploy !== 'aws' ? ['db-postgres-pglite'] : []),
    ...(dockerDb ? ['db-postgres-docker'] : []),
    ...own,
    ...(platform ? ['platform'] : []),
  ]
}

const projectPath = (path) =>
  join(dirname(path), basename(path) === '_gitignore' ? '.gitignore' : basename(path))

const targetFiles = () =>
  readdirSync(join(published, 'targets'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => {
      const base = join(published, 'targets', entry.name)
      return filesOf(base)
        .filter((file) => !ENGLISH_DOC.test(file))
        .map((file) => ({
          target: entry.name,
          file,
          path: projectPath(relative(base, file)),
        }))
    })

const templateFiles = () => {
  const template = join(published, 'template')
  return new Map(
    filesOf(template)
      .filter((file) => !ENGLISH_DOC.test(file))
      .map((file) => [projectPath(relative(template, file)), file]),
  )
}

const inChosenOrder = (entries, chosen) =>
  chosen.flatMap((name) => entries.filter(({ target }) => target === name))

const checkPackageFields = (dir, files, chosen, templateOf) => {
  const paths = new Set(files.map(({ path }) => path).filter(isPackageJson))
  for (const path of paths) {
    const entries = files.filter((entry) => entry.path === path)
    const chosenPackages = inChosenOrder(entries, chosen).map(({ file }) => readJson(file))
    const otherPackages = entries
      .filter(({ target }) => !chosen.includes(target))
      .map(({ file }) => readJson(file))
    const base = templateOf.has(path) ? readJson(templateOf.get(path)) : {}
    const result = existsSync(join(dir, path)) ? readJson(dir, path) : {}
    for (const field of PACKAGE_FIELDS) {
      const added = Object.assign({}, ...chosenPackages.map((pkg) => pkg[field]))
      for (const [key, value] of Object.entries(added))
        assert.equal(result[field]?.[key], value, `${path} ${field} ${key}`)
      for (const key of otherPackages.flatMap((pkg) => Object.keys(pkg[field] ?? {})))
        if (!(key in added) && !(key in (base[field] ?? {})))
          assert.ok(!(key in (result[field] ?? {})), `選んでいないのに ${path} ${field} に ${key}`)
    }
  }
}

const keyLines = (text, projectName, { expo, deploy }, chosen) =>
  text
    .replaceAll('my-app', projectName)
    .split('\n')
    .filter((line) => {
      const tag = line.match(TAGGED_LINE)?.[2]
      return tag === undefined || chosen.includes(tag)
    })
    .map((line) => line.replace(TAGGED_LINE, '$1'))
    .filter(
      (line) =>
        line.trim() &&
        (expo || !MOBILE_ONLY.test(line)) &&
        (deploy === 'cloudflare' || !CLOUDFLARE_ONLY.test(line)),
    )

const checkAppendedFiles = (dir, projectName, flags, files, chosen, templateOf) => {
  for (const path of new Set(files.map((entry) => entry.path).filter(isAppended))) {
    if (!existsSync(join(dir, path)) || (flags.platform && path.endsWith('.md'))) continue
    const lines = readText(dir, path).split('\n')
    const entries = files.filter((entry) => entry.path === path)
    const linesOf = (entry) => keyLines(readText(entry.file), projectName, flags, chosen)
    const known = new Set(
      templateOf.has(path)
        ? keyLines(readText(templateOf.get(path)), projectName, flags, chosen)
        : [],
    )
    let cursor = 0
    for (const entry of inChosenOrder(entries, chosen))
      for (const line of linesOf(entry)) {
        const index = lines.indexOf(line, cursor)
        assert.ok(index >= 0, `${path} ${entry.target}: ${line}`)
        known.add(line)
        cursor = index + 1
      }
    for (const entry of entries.filter(({ target }) => !chosen.includes(target)))
      for (const line of linesOf(entry))
        if (!known.has(line))
          assert.ok(!lines.includes(line), `選んでいないのに ${path} に ${line}（${entry.target}）`)
  }
}

const checkTargets = (dir, projectName, flags) => {
  const chosen = chosenTargets(flags)
  const files = targetFiles()
  const templateOf = templateFiles()
  const wanted = new Set(
    files
      .filter(({ target }) => chosen.includes(target))
      .map(({ path }) => path)
      .filter((path) => !flags.platform || !OWN_LOGIN_PATHS.some((own) => path.startsWith(own))),
  )
  for (const path of wanted) assert.ok(existsSync(join(dir, path)), path)
  for (const { target, path } of files)
    if (!wanted.has(path) && !templateOf.has(path))
      assert.ok(!existsSync(join(dir, path)), `${target}: ${path}`)
  checkPackageFields(dir, files, chosen, templateOf)
  checkAppendedFiles(dir, projectName, flags, files, chosen, templateOf)
}

const localEnvFiles = ({ deploy, db }) => [
  {
    path: 'apps/api/.dev.vars',
    exists: deploy === 'cloudflare',
    fixed: {},
    random: ['BETTER_AUTH_SECRET'],
  },
  {
    path: 'apps/api/.env.deploy',
    exists: deploy === 'cloudflare',
    fixed: db === 'postgres' ? { DATABASE_URL: '' } : {},
    random: ['BETTER_AUTH_SECRET'],
  },
  {
    path: '.env',
    exists: deploy !== 'cloudflare',
    fixed: { BETTER_AUTH_URL: `http://localhost:${PORTS.web}` },
    random: [
      'BETTER_AUTH_SECRET',
      ...(deploy === 'node' && db === 'postgres' ? ['POSTGRES_PASSWORD'] : []),
    ],
  },
  {
    path: '.env.aws',
    exists: deploy === 'aws',
    fixed: { TF_STATE_BUCKET: '', AWS_REGION: '' },
    random: ['TF_VAR_better_auth_secret'],
  },
  {
    path: '.env.aws.local',
    exists: deploy === 'aws',
    fixed: {},
    random: ['TF_VAR_better_auth_secret'],
  },
]

const checkLocalEnv = (dir, flags) => {
  for (const { path, exists, fixed, random } of localEnvFiles(flags)) {
    assert.equal(existsSync(join(dir, path)), exists, path)
    if (!exists) continue
    assert.equal(statSync(join(dir, path)).mode & 0o777, 0o600, `${path} の権限`)
    const values = envOf(dir, path)
    assert.deepEqual(Object.keys(values).sort(), [...Object.keys(fixed), ...random].sort(), path)
    for (const [key, value] of Object.entries(fixed))
      assert.equal(values[key], value, `${path} ${key}`)
    for (const key of random) {
      assert.match(values[key], RANDOM_VALUES[key], `${path} ${key}`)
      secrets.push(values[key])
    }
    const ignored = spawnSync('git', ['check-ignore', '-q', '--', path], { cwd: dir, env })
    assert.equal(ignored.status, 0, `${path} が git の管理に入ります`)
  }
}

const checkComposeEnv = (dir) => {
  if (!existsSync(join(dir, 'compose.yaml'))) return
  const defined = envOf(dir, '.env')
  for (const [, name] of readText(dir, 'compose.yaml').matchAll(/\$\{(\w+):\?/g))
    assert.ok(name in defined, `compose.yaml に要る ${name} が .env に無い`)
}

const checkDockerDb = (dir) => {
  const url = 'postgresql://postgres:postgres@127.0.0.1:54320/postgres'
  const compose = readText(dir, 'compose.dev.yaml')
  assert.match(compose, /127\.0\.0\.1:54320:5432/)
  assert.match(compose, /POSTGRES_PASSWORD: postgres\n/)
  assert.ok(readText(dir, 'apps/api/drizzle.config.ts').includes(url), 'drizzle.config.ts')
  assert.ok(
    readJson(dir, 'apps/api/package.json').scripts['db:run'].includes(`DATABASE_URL=${url} `),
    'apps/api の db:run',
  )
}

const PASSES_TO_DB = /\bpnpm (?:--filter \S+ )?db (?!&&)/

const THROUGH_LOCAL_AWS = /^node (?:\.\.\/\.\.\/)?tools\/aws-local\.mjs with /

const checkAwsLocalDb = (dir) => {
  const { scripts, devDependencies } = readJson(dir, 'apps/api/package.json')
  for (const name of ['dev', 'db:migrate', 'db:studio'])
    assert.match(
      scripts[name],
      THROUGH_LOCAL_AWS,
      `apps/api の ${name} が、手元の RDS を通っていない`,
    )
  assert.ok(!('db' in scripts) && !('db:run' in scripts), 'apps/api に PGlite の db・db:run')
  assert.ok(
    !Object.keys(devDependencies).some((name) => name.includes('pglite')),
    'apps/api に PGlite の依存',
  )
  assert.ok(!readText(dir, '.gitignore').split('\n').includes('.data/'), '.gitignore の .data/')
}

const checkLocalDb = (dir, { deploy, db, dockerDb }) => {
  if (db !== 'postgres') return
  if (deploy === 'aws') return checkAwsLocalDb(dir)
  const scripts = readJson(dir, 'apps/api/package.json').scripts
  const problems = []
  if (!scripts['db:run']?.includes(dockerDb ? 'DATABASE_URL=' : '--include-database-url'))
    problems.push('apps/api の db:run が、DATABASE_URL を渡さない')
  if (!scripts.dev?.startsWith('pnpm db:run "'))
    problems.push('apps/api の dev が、db:run を通っていない')
  if (
    deploy === 'node' &&
    !readJson(dir, 'apps/server/package.json').scripts.start?.startsWith(
      'pnpm --filter @app/api db:run "',
    )
  )
    problems.push('apps/server の start が、apps/api の db:run を通っていない')
  for (const file of filesOf(dir).filter(isPackageJson))
    for (const [name, command] of Object.entries(readJson(file).scripts ?? {})) {
      const label = `${relative(dir, file)} の ${name}`
      const passes = PASSES_TO_DB.test(command) || command.includes('--include-database-url')
      if (passes && (dockerDb || label !== 'apps/api/package.json の db:run'))
        problems.push(`${label}: db に引数を渡している（--docker-db の db は docker compose）`)
    }
  assert.deepEqual(problems, [])
}

const checkScriptReferences = (dir) => {
  const packages = Object.fromEntries(
    filesOf(dir)
      .filter(isPackageJson)
      .map((file) => readJson(file))
      .map((pkg) => [pkg.name, pkg]),
  )
  const missing = Object.values(packages).flatMap(({ name, scripts = {} }) =>
    Object.entries(scripts).flatMap(([key, command]) => [
      ...[...command.matchAll(/pnpm --filter (\S+) (run )?([^\s"-][^\s"]*)/g)]
        .filter(([, , run, script]) => run || !['exec', 'dlx', 'add'].includes(script))
        .filter(([, target, , script]) => !packages[target]?.scripts?.[script])
        .map(([call]) => `${name} の ${key}: ${call}`),
      ...[...command.matchAll(/\bpnpm (?:run )?([a-z][\w:-]*)/g)]
        .filter(([, script]) => !BUILTIN_PNPM.includes(script) && !scripts[script])
        .map(([call]) => `${name} の ${key}: ${call}（同じ package.json に無い）`),
    ]),
  )
  assert.deepEqual(missing, [])
}

const checkHookReferences = (dir, files) => {
  const rootScripts = readJson(dir, 'package.json').scripts
  for (const file of files) {
    const label = relative(dir, file).split(sep).join('/')
    if (!/^\.(husky|github)\//.test(label)) continue
    for (const [call, script] of readText(file).matchAll(/\bpnpm (?:run )?([a-z][\w:-]*)/g))
      if (!BUILTIN_PNPM.includes(script))
        assert.ok(script in rootScripts, `${label} が呼ぶ ${call} が、ルートの scripts に無い`)
  }
}

const checkShell = (dir) => {
  const husky = join(dir, '.husky')
  for (const file of filesOf(husky).filter((path) => !relative(husky, path).startsWith('_'))) {
    const checked = spawnSync('sh', ['-n', file], { encoding: 'utf8' })
    assert.equal(checked.status, 0, `${relative(dir, file)} の文法: ${checked.stderr}`)
  }
}

const deployJob = (workflow) => workflow.split(/^ {2}deploy:\n/m)[1] ?? ''

const checkNoSecretsBeforeInstall = (workflow) => {
  const [before, after] = deployJob(workflow).split(/^ {6}- run: pnpm install --frozen-lockfile\n/m)
  assert.doesNotMatch(
    before,
    /secrets\.|vars\./,
    'pnpm install の段より前に、秘密の値と Variables を渡さない',
  )
  assert.match(after, /^ {6}- /, 'pnpm install の段に、env を付けない')
}

const checkDeployWorkflow = (dir, db, platform) => {
  const workflow = readText(dir, '.github/workflows/deploy.yml')
  assert.match(workflow, /^ {4}branches: \[main\]$/m)
  assert.match(workflow, /^ {2}workflow_dispatch:$/m)
  assert.doesNotMatch(workflow, /pull_request/)
  assert.match(workflow, /^ {4}uses: \.\/\.github\/workflows\/ci\.yml$/m)
  assert.match(workflow, /^ {4}needs: \[check, ready\]$/m)
  assert.match(workflow, /^ {4}if: needs\.ready\.outputs\.ok == 'true'$/m)
  assert.match(workflow, /^ {8}run: pnpm deploy:cf$/m)
  const ready = workflow.split(/^ {2}ready:\n/m)[1]?.split(/^ {2}deploy:\n/m)[0] ?? ''
  for (const name of ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID'])
    assert.ok(ready.includes(`secrets.${name}`), `ready が ${name} を見る`)
  const job = deployJob(workflow)
  const envOf = (text) => [...text.matchAll(/^ +([A-Z_]+): /gm)].map(([, name]) => name)
  const writing = job.split(/^ {6}- /m).find((step) => step.includes('for key in')) ?? ''
  const written = writing.match(/for key in ([A-Z_ ]+); do/)?.[1].split(' ') ?? []
  assert.ok(written.length > 0, '.env.deploy に書く名前')
  for (const name of written)
    assert.ok(envOf(writing).includes(name), `${name} が、.env.deploy に書く段の env に無い`)
  const needed = platform
    ? ['PLATFORM_SECRET', 'WEB_ORIGIN', 'VITE_API_URL', 'VITE_PLATFORM_URL']
    : ['BETTER_AUTH_SECRET', 'BETTER_AUTH_URL', 'WEB_ORIGIN']
  for (const name of needed) assert.ok(envOf(job).includes(name), `deploy の env に ${name}`)
  assert.equal(written.includes('BETTER_AUTH_SECRET'), !platform)
  assert.equal(written.includes('PLATFORM_SECRET'), Boolean(platform))
  assert.equal(
    workflow.includes('DATABASE_URL'),
    db === 'postgres',
    'DATABASE_URL は、PostgreSQL のアプリの deploy.yml にだけある',
  )
  checkNoSecretsBeforeInstall(workflow)
}

const checkDeployEnvironment = (dir, platform) => {
  const copy = join(root, `deploy-env-${basename(dir)}`)
  cpSync(dir, copy, { recursive: true })
  const stubs = join(copy, 'stub-bin')
  mkdirSync(stubs)
  const log = join(copy, 'deploy.log')
  writeFileSync(
    join(stubs, 'pnpm'),
    [
      '#!/bin/sh',
      'case "$*" in',
      '  *--secrets-file*)',
      '    while IFS== read -r key value; do',
      '      [ -n "$key" ] || continue',
      '      if printenv "$key" >/dev/null; then seen=$(printenv "$key"); else seen="<unset>"; fi',
      '      printf "%s\\t%s\\t%s\\n" "$key" "$value" "$seen" >> "$DEPLOY_LOG"',
      '    done < apps/api/.env.deploy ;;',
      'esac',
      '',
    ].join('\n'),
    { mode: 0o755 },
  )
  writeFileSync(
    join(stubs, 'cf'),
    ['#!/bin/sh', `echo '{"subdomain":{"url":"https://'"$3"'.test.workers.dev"}}'`, ''].join('\n'),
    { mode: 0o755 },
  )
  mkdirSync(join(copy, 'node_modules/cf'), { recursive: true })
  writeFileSync(
    join(copy, 'node_modules/cf/package.json'),
    JSON.stringify({ name: 'cf', type: 'module', exports: { './config': './config.mjs' } }),
  )
  writeFileSync(
    join(copy, 'node_modules/cf/config.mjs'),
    [
      'const anything = new Proxy({}, { get: () => () => ({}) })',
      'export const defineConfig = (config) => config',
      'export const bindings = anything',
      'export const triggers = anything',
      '',
    ].join('\n'),
  )
  writeFileSync(
    join(copy, 'apps/api/.env.deploy'),
    `${platform ? 'PLATFORM_SECRET' : 'BETTER_AUTH_SECRET'}=secret-from-actions\n`,
  )
  const emptyVariables = platform
    ? { WEB_ORIGIN: '', VITE_API_URL: '', VITE_PLATFORM_URL: '' }
    : { BETTER_AUTH_URL: '', WEB_ORIGIN: '' }
  const result = spawnSync(process.execPath, ['deploy.cf.mjs'], {
    cwd: copy,
    env: {
      ...env,
      ...emptyVariables,
      PATH: [stubs, env.PATH].join(delimiter),
      DEPLOY_LOG: log,
    },
    encoding: 'utf8',
  })
  assert.equal(result.status, 0, result.stderr)
  const rows = readText(log)
    .split('\n')
    .filter((line) => line !== '')
    .map((line) => line.split('\t'))
  for (const key of platform ? ['WEB_ORIGIN'] : ['BETTER_AUTH_URL', 'WEB_ORIGIN'])
    assert.ok(
      rows.some(([name, value]) => name === key && value.startsWith('https://')),
      `${key} が、公開の流れで .env.deploy に書き足される`,
    )
  for (const [key, value, seen] of rows)
    assert.ok(
      seen === '<unset>' || seen === value,
      `${key}: 空の環境変数が、.env.deploy に書き足した値を上書きする（環境変数 ${seen}・ファイル ${value}）`,
    )
  rmSync(copy, { recursive: true, force: true })
}

const READY_KINDS = { secret: 'secrets', variable: 'vars' }

const checkAwsWorkflow = (dir) => {
  const workflow = readText(dir, '.github/workflows/deploy.yml')
  assert.match(workflow, /^ {4}branches: \[main\]$/m)
  assert.match(workflow, /^ {2}workflow_dispatch:$/m)
  assert.doesNotMatch(workflow, /pull_request/)
  assert.match(workflow, /^ {4}uses: \.\/\.github\/workflows\/ci\.yml$/m)
  assert.match(workflow, /^ {4}needs: \[check, ready\]$/m)
  assert.match(workflow, /^ {4}if: needs\.ready\.outputs\.ok == 'true'$/m)
  assert.match(workflow, /^ {8}run: pnpm deploy:aws$/m)
  checkNoSecretsBeforeInstall(workflow)
  assert.match(deployJob(workflow), /^ {6}id-token: write$/m, '鍵を置かず、OIDC で入る')
  assert.doesNotMatch(workflow, /AWS_ACCESS_KEY_ID|AWS_SECRET_ACCESS_KEY/, '鍵を GitHub に置かない')
  assert.match(workflow, /^ {10}terraform_wrapper: false$/m)
  const version = workflow.match(/^ {10}terraform_version: (\d\S*)$/m)?.[1]
  assert.ok(version, 'terraform_version')
  assert.ok(
    readText(dir, 'compose.aws.yaml').includes(`image: hashicorp/terraform:${version}`),
    'Terraform の版が、手元（compose.aws.yaml）と同じ',
  )
  const withoutTrigger = (yaml) => yaml.replace(/^on:\n(?: {2}.*\n)+/m, '')
  assert.equal(
    withoutTrigger(readText(dir, '.github/workflows/ci.yml')),
    withoutTrigger(readText(HERE, 'targets/server/.github/workflows/ci.yml')),
    'AWS の ci.yml は、Node.js のサーバの ci.yml を、呼ばれる形にしただけ',
  )
  const readme = readText(dir, 'README.md')
  for (const [, name] of workflow.matchAll(/\b(?:secrets|vars)\.([A-Z_]+)/g))
    assert.ok(readme.includes(name), `deploy.yml が使う ${name} が、README に無い`)
}

const checkDeployReady = (dir) => {
  const workflow = readText(dir, '.github/workflows/deploy.yml')
  const readme = readText(dir, 'README.md')
  const entries = filesOf(join(dir, 'tools/deploy-ready'))
    .filter((file) => file.endsWith('.json'))
    .flatMap((file) => readJson(file))
  const steps = entries.filter(({ note }) => note === undefined)
  const notes = entries.flatMap(({ note }) => (note === undefined ? [] : [note]))
  assert.ok(steps.length > 0, 'deploy:ready が見る項目')
  assert.ok(
    notes.some((note) => note.includes('GitHub Actions')),
    'deploy:ready は、この一覧がどの道の分かを言う',
  )
  for (const { kind, names, command } of steps) {
    assert.ok(READY_KINDS[kind], `deploy:ready の kind: ${kind}`)
    for (const name of names)
      assert.ok(
        workflow.includes(`${READY_KINDS[kind]}.${name}`),
        `deploy.yml が使わない値を、deploy:ready が見る: ${name}`,
      )
    if (command)
      assert.equal(command.split(' | ').at(-1), `gh secret set ${names[0]}`, 'AI が代わりに入れる')
  }
  for (const text of [...steps.map(({ how }) => how), ...notes])
    for (const [, section] of text.matchAll(/「([^」]+)」/g))
      assert.ok(readme.includes(section), `deploy:ready が指す節が README に無い: ${section}`)
  assert.deepEqual(
    [...readText(dir, 'tools/deploy-ready.mjs').matchAll(/\bgh\(([^)]*)\)/g)]
      .map(([, args]) => args)
      .sort(),
    ["'auth', 'status'", "kind, 'list', '--json', 'name'"],
    'deploy:ready は、gh に名前の一覧しか頼まない（値を読まず、書き込まない）',
  )
}

const checkLocalChecks = (dir, deploy, db, platform) => {
  const ci = readText(dir, '.github/workflows/ci.yml')
  assert.doesNotMatch(ci, /pull_request/)
  if (deploy === 'cloudflare' || deploy === 'aws') {
    assert.match(ci, /^on:\n {2}workflow_call:\n/m)
    assert.doesNotMatch(ci, /push:/)
    if (deploy === 'aws') checkAwsWorkflow(dir)
    else {
      checkDeployWorkflow(dir, db, platform)
      checkDeployEnvironment(dir, platform)
    }
    checkDeployReady(dir)
  } else {
    assert.match(ci, /branches: \[main\]/)
    assert.ok(!existsSync(join(dir, '.github/workflows/deploy.yml')))
  }
  const prePush = readText(dir, '.husky/pre-push')
  assert.match(prePush, /^pnpm check$/m)
  assert.equal(
    prePush.includes('cf deploy --dry-run'),
    deploy === 'cloudflare',
    `${deploy} の空実行`,
  )
  if (deploy === 'cloudflare')
    assert.match(
      prePush,
      /^if touched '\^\(apps\/api\/\|packages\/\|tools\/\|pnpm-lock\\\.yaml\)'; then .*cf deploy --dry-run; fi$/m,
    )
}

const checkNoTests = (dir, files) => {
  const names = files.map((file) => relative(dir, file).split(sep).join('/'))
  assert.deepEqual(
    names.filter(
      (name) => !name.startsWith('e2e/') && /(^|\/)tests\/|\.(test|spec)\.[^/]+$/.test(name),
    ),
    [],
    'テストのファイルが無い',
  )
  assert.doesNotMatch(
    textOf(files),
    /vitest|pnpm test|@app\/api test|key: 'tests'/,
    'テストの語が無い',
  )
  for (const file of files.filter(isPackageJson))
    assert.ok(!('test' in (readJson(file).scripts ?? {})), `${relative(dir, file)} に test が無い`)
  assert.ok(
    !readJson(dir, 'apps/api/tsconfig.json').include.includes('tests'),
    'tsconfig の include',
  )
}

const SEARCH_BY_TEXT = /getByText|getByRole|getByLabel|getByPlaceholder|getByTitle|getByAltText/

const E2E_SPECS = ['notes.spec.ts', 'guard.spec.ts', 'auth-surface.spec.ts']

const SHARED_E2E_VALUES = /API_PORT|e2e-password|@example\.com/

const USED_AUTH_PATHS = ['/get-session', '/sign-in/email', '/sign-up/email', '/sign-out']

const checkAuthSurface = (dir, { expo }) => {
  assert.deepEqual(readJson(dir, 'apps/api/package.json').exports['./auth'], {
    types: './src/auth.ts',
    import: './src/auth.ts',
  })
  const auth = readText(dir, 'apps/api/src/auth.ts')
  assert.match(auth, /^export const CLOSED_PATHS = \[$/m, 'auth.ts: CLOSED_PATHS を export する')
  assert.match(auth, /^ {4}disabledPaths: CLOSED_PATHS,$/m, 'auth.ts: disabledPaths に渡す')
  const spec = readText(dir, 'e2e/web/auth-surface.spec.ts')
  assert.equal(spec.includes("  '/expo-authorization-proxy',\n"), expo, 'KEPT の Expo の口')
  for (const path of USED_AUTH_PATHS) assert.ok(spec.includes(`  '${path}',\n`), `KEPT に ${path}`)
}

const checkE2e = (dir, { expo, deploy }) => {
  const scripts = readJson(dir, 'package.json').scripts
  const e2eWeb = 'pnpm --filter @app/e2e-web e2e'
  assert.equal(
    scripts['e2e:web'],
    deploy === 'aws' ? `node tools/aws-local.mjs with ${e2eWeb}` : e2eWeb,
  )
  assert.equal(scripts['e2e:mobile'], expo ? 'node tools/e2e-mobile.mjs' : undefined)
  const web = readJson(dir, 'e2e/web/package.json')
  assert.equal(web.name, '@app/e2e-web')
  assert.equal(web.scripts.e2e, 'playwright test')
  assert.match(web.devDependencies['@playwright/test'], /^\d+\.\d+\.\d+$/, 'Playwright の版は固定')
  assert.equal(web.devDependencies['@app/api'], 'workspace:*')
  assert.match(readText(dir, 'pnpm-workspace.yaml'), /^ {2}- 'e2e\/\*'$/m)
  for (const file of ['tsconfig.json', 'playwright.config.ts', 'shared.ts', ...E2E_SPECS])
    assert.ok(existsSync(join(dir, 'e2e/web', file)), `e2e/web/${file}`)
  const config = readText(dir, 'e2e/web/playwright.config.ts')
  assert.match(config, /from '@app\/api\/limits'/)
  assert.match(config, /gracefulShutdown: \{ signal: 'SIGTERM'/)
  assert.ok(config.includes('${API_PORT}/api/health`'), 'サーバが起きるのを、/api/health で待つ')
  for (const spec of E2E_SPECS) {
    const text = readText(dir, 'e2e/web', spec)
    assert.doesNotMatch(text, SEARCH_BY_TEXT, `${spec}: ID で探す`)
    assert.doesNotMatch(
      text,
      SHARED_E2E_VALUES,
      `${spec}: サーバの URL・パスワード・メールアドレスの式は shared.ts に 1 つだけ`,
    )
  }
  checkAuthSurface(dir, { expo })
  for (const file of [...filesOf(join(dir, '.husky')), ...filesOf(join(dir, '.github'))])
    assert.doesNotMatch(readText(file), /e2e/i, `${relative(dir, file)}: E2E を流さない`)
  const eslint = readText(dir, 'eslint.config.mjs')
  assert.ok(eslint.includes("'local/test-ids': ['error', 'data-testid']"), 'local/test-ids（画面）')
  assert.equal(
    eslint.includes("'local/test-ids': ['error', 'testID']"),
    expo,
    'local/test-ids（スマホ）',
  )
  assert.equal(existsSync(join(dir, 'tools/e2e-mobile.mjs')), expo)
  assert.equal(existsSync(join(dir, 'apps/mobile/.maestro/notes.yaml')), expo)
  if (expo)
    assert.doesNotMatch(
      readText(dir, 'apps/mobile/.maestro/notes.yaml').replace(
        /^ {4}text: (今はしない\|)?Not Now\n/m,
        '',
      ),
      /tapOn: \S|\btext:/,
      'Maestro は id: で部品を探す（文言で探すのは、OS のパスワード保存の画面だけ）',
    )
}

const GENERATE = [
  'crud',
  'post',
  'title:string',
  'body:text?',
  'done:boolean',
  'count:integer?',
  'startedOn:date',
  'endedOn:date?',
]

const REFUSED = [
  ['crud', 'comment', 'title:blob'],
  ['crud', 'comment'],
  ['crud', 'comment', 'id:string'],
  ['crud', 'comment', 'title:string', 'createdByUser:string'],
  ['crud', 'comment', 'title:string', 'done:boolean?'],
  ['crud', 'comment', 'body:text?'],
]

const generateIn = (cwd, ...args) => {
  rmSync(pnpmLog, { force: true })
  return spawnSync(process.execPath, [join(published, 'index.mjs'), 'g', '--lang', 'ja', ...args], {
    cwd,
    env: { ...env, FAKE_PNPM_EXIT: '0' },
    encoding: 'utf8',
  })
}

const syntaxErrorsOf = (path, text) =>
  ts.transpileModule(text, {
    fileName: path,
    reportDiagnostics: true,
    compilerOptions: { jsx: ts.JsxEmit.Preserve },
  }).diagnostics

let rulesChecked = false

const specTitleOf = (words, name) => format(words.genSpecName, { name })

const relationsOf = (copy) => join(copy, 'apps/api/src/db/relations.ts')

const checkGenerateRules = (dir) => {
  const copy = join(root, `generate-rules-${basename(dir)}`)
  cpSync(dir, copy, { recursive: true })
  const calls = () => pnpmCalls().map((call) => call.slice(copy.length + 1).split(' ')[0])
  const quiet = generateIn(copy, 'crud', 'memo', 'title:string', '--no-migrate')
  assert.equal(quiet.status, 0, quiet.stdout + quiet.stderr)
  assert.deepEqual(calls(), ['exec', 'exec', 'routes'], '--no-migrate は、migration を作らない')
  assert.match(quiet.stdout, /pnpm db:generate/, '--no-migrate は、あとで db:generate を案内する')
  assert.doesNotMatch(
    quiet.stdout,
    /fake-pnpm routes/,
    '画面のビルドの出力は、うまくいったときは出さない',
  )
  const loud = spawnSync(
    process.execPath,
    [join(published, 'index.mjs'), 'g', '--lang', 'ja', 'crud', 'loud', 'title:string'],
    { cwd: copy, env: { ...env, FAKE_PNPM_EXIT: '1' }, encoding: 'utf8' },
  )
  assert.match(loud.stderr, /fake-pnpm routes/, '失敗したときは、ビルドの出力をそのまま出す')
  assert.doesNotMatch(
    readText(copy, 'apps/web/src/components/memo-fields.tsx'),
    /inputOf/,
    '写すだけなら、inputOf を出さない',
  )
  assert.match(
    readText(copy, 'apps/web/src/components/memo-form.tsx'),
    /add\.mutate\(form\.draft,/,
    '写すだけなら、下書きをそのまま送る',
  )
  const authored = generateIn(copy, 'crud', 'book', 'title:string', 'author:string', '--no-migrate')
  assert.equal(authored.status, 0, authored.stdout + authored.stderr)
  const relations = readFileSync(relationsOf(copy), 'utf8')
  assert.match(
    relations,
    /\bbooks: \{\n\s+createdByUser: r\.one\.user\(/,
    '作った人への関係の名前は createdByUser（author という項目と、ぶつからない）',
  )
  assert.match(
    relations,
    /\bnotes: \{\n\s+author: r\.one\.user\(/,
    '見本のメモの関係の名前（author）は、変えない',
  )
  assert.match(
    readText(copy, 'apps/api/src/db/schema/books.ts'),
    /^\s+author: text\(\)\.notNull\(\),$/m,
    'author という項目で、表ができる',
  )
  const english = generateIn(copy, 'crud', 'item', 'title:string', '--no-migrate', '--lang', 'en')
  assert.match(english.stdout, /^Next:/m, '--lang en は、道具の文を英語にする')
  assert.ok(
    readText(copy, 'e2e/web/items.spec.ts').includes(specTitleOf(MESSAGES.ja, 'item')),
    '通し検証の題は、--lang でなく、アプリを作ったときの言語',
  )
  rmSync(join(copy, 'apps/web/src/components/app-header.tsx'))
  const bare = generateIn(copy, 'crud', 'tag', 'title:string', '--no-migrate')
  assert.ok(bare.stdout.includes(MESSAGES.ja.genNextOwnNav), 'app-header.tsx が無いアプリの案内')
  rmSync(copy, { recursive: true, force: true })
  const plain = join(root, `generate-plain-${basename(dir)}`)
  cpSync(dir, plain, { recursive: true })
  const original = readFileSync(relationsOf(plain), 'utf8')
  const rewriteRelations = (to) =>
    writeFileSync(relationsOf(plain), original.replace('{ ...authSchema, ...notesSchema }', to))
  rewriteRelations('schemas')
  const odd = snapshot(plain)
  assert.equal(generateIn(plain, ...GENERATE).status, 1, '受けられない defineRelations の形')
  assert.deepEqual(snapshot(plain), odd, '受けられない形では、何も書かずに止まる')
  rewriteRelations('authSchema')
  const bareRelations = generateIn(plain, ...GENERATE)
  assert.equal(bareRelations.status, 0, bareRelations.stdout + bareRelations.stderr)
  assert.match(
    readFileSync(relationsOf(plain), 'utf8'),
    /defineRelations\(\{ \.\.\.authSchema, \.\.\.postsSchema \}, /,
    'defineRelations(authSchema, …) は、{ ...authSchema, … } に直して足す',
  )
  rmSync(plain, { recursive: true, force: true })
}

const checkGenerate = (dir, { db }) => {
  const copy = join(root, `generate-${basename(dir)}`)
  cpSync(dir, copy, { recursive: true })
  const before = snapshot(copy)
  const generated = generateIn(copy, ...GENERATE)
  assert.equal(generated.status, 0, generated.stdout + generated.stderr)
  assert.deepEqual(
    pnpmCalls().map((call) => call.slice(copy.length + 1).split(' ')[0]),
    ['exec', 'exec', 'db:generate', 'routes'],
    'pnpm g crud が流す pnpm',
  )
  const after = snapshot(copy)
  const added = Object.keys(after).filter((path) => !(path in before))
  const changed = Object.keys(before).filter((path) => after[path] !== before[path])
  assert.equal(added.length, 16, `pnpm g crud が作ったファイル: ${added}`)
  assert.equal(changed.length, 10, `pnpm g crud が足したファイル: ${changed}`)
  for (const path of [...added, ...changed].filter((file) => /\.tsx?$/.test(file)))
    assert.deepEqual(syntaxErrorsOf(path, after[path]), [], path)
  const table = after['apps/api/src/db/schema/posts.ts']
  assert.ok(table.includes(db === 'sqlite' ? 'sqliteTable' : 'pgTable'), '表は、選んだ DB のもの')
  assert.match(table, /^\s+body: text\(\),$/m, '任意の項目は、DB が null を許す')
  assert.match(table, /^\s+title: text\(\)\.notNull\(\),$/m, '必須の項目は、DB が null を許さない')
  assert.match(
    table,
    db === 'sqlite'
      ? /^\s+startedOn: text\('started_on'\)\.notNull\(\),$/m
      : /^\s+startedOn: date\('started_on', \{ mode: 'string' \}\)\.notNull\(\),$/m,
    '日付の列は、PostgreSQL では date、SQLite では text',
  )
  assert.match(
    after['apps/api/src/routes/posts.ts'],
    /endedOn: z\.iso\.date\(\w+\.endedOnNotDate\)\.nullable\(\)/,
    '任意の日付は、サーバが null を許す',
  )
  assert.match(
    after['apps/web/src/components/post-fields.tsx'],
    /form\.text\('startedOn'\)\} type="date"/,
    '日付の入力欄は type="date"',
  )
  assert.match(
    after['apps/api/src/routes/posts.ts'],
    /\.transform\(\(value\) => value \|\| null\)/,
    '任意の項目は、サーバが空の文字を null にする',
  )
  assert.ok(
    after['e2e/web/posts.spec.ts'].includes(specTitleOf(MESSAGES.ja, 'post')),
    '通し検証の題は、アプリの言語',
  )
  for (const [cwd, args] of [
    [copy, GENERATE],
    [join(copy, 'apps'), GENERATE],
    ...REFUSED.map((refused) => [copy, refused]),
  ]) {
    assert.equal(generateIn(cwd, ...args).status, 1, args.join(' '))
    assert.deepEqual(snapshot(copy), after, `${args.join(' ')}: 何も書かずに止まる`)
  }
  assert.ok(
    generateIn(copy, ...GENERATE).stderr.includes(MESSAGES.ja.genExistsHint),
    '同じ名前のファイルで止まるときは、消してから流し直すと言う',
  )
  writeFileSync(join(copy, 'apps/api/src/db/schema/columns.ts'), '')
  assert.equal(generateIn(copy, 'crud', 'comment', 'title:string').status, 1, 'DB が分からない')
  rmSync(copy, { recursive: true, force: true })
  if (!rulesChecked) {
    rulesChecked = true
    checkGenerateRules(dir)
  }
}

let englishTitleChecked = false

const checkEnglishSpecTitle = (dir) => {
  const copy = join(root, 'generate-english')
  cpSync(dir, copy, { recursive: true })
  const generated = generateIn(copy, 'crud', 'post', 'title:string')
  assert.equal(generated.status, 0, generated.stdout + generated.stderr)
  assert.ok(
    readText(copy, 'e2e/web/posts.spec.ts').includes(specTitleOf(MESSAGES.en, 'post')),
    '英語のアプリの通し検証の題は、--lang ja を付けても英語',
  )
  rmSync(copy, { recursive: true, force: true })
}

const checkGenerateStops = (dir) => {
  const copy = join(root, `generate-${basename(dir)}`)
  cpSync(dir, copy, { recursive: true })
  const before = snapshot(copy)
  const stopped = generateIn(copy, ...GENERATE)
  assert.equal(stopped.status, 1)
  assert.match(stopped.stderr, /--platform/)
  assert.deepEqual(snapshot(copy), before, '--platform では、何も書かずに止まる')
  rmSync(copy, { recursive: true, force: true })
}

const PLAN_TEXT = [
  'お店の予約を受け付ける。',
  '- お客さんが日時を選ぶ',
  '# 見出しに見える行',
  '* _強調_ と `コード` と ``` の囲み',
].join('\n')
const PLAN_FENCE = '`'.repeat(4)
const PLAN_FIGMA = 'https://example.com/design'
const PLAN_DEPLOYS = { cloudflare: 'Cloudflare', aws: 'AWS', node: 'Node.js のサーバ' }
const PLAN_DBS = { postgres: 'PostgreSQL', sqlite: 'SQLite' }
const PLAN_LOGINS = { own: '自前（better-auth）', platform: 'プラットフォームに聞く' }
const REFUSED_PLANS = [
  [],
  ['予約', 'を受け付ける'],
  ['予約', '--figma', 'not a url'],
  ['予約', '--figma'],
]
const PLAN_HEADINGS = {
  ja: [
    '作るもの',
    'デザイン',
    'このアプリの土台',
    '画面',
    'データ',
    'API',
    '裏で動かすもの',
    '人がすること',
    '確かめ方',
    '公開した URL',
  ],
  en: [
    'What to build',
    'Design',
    'What this app is built on',
    'Screens',
    'Data',
    'API',
    'Background work',
    'What a person has to do',
    'How to check',
    'Deployed URL',
  ],
}
const PLAYBOOK_QUOTES = { ja: (heading) => `「${heading}」`, en: (heading) => `"${heading}"` }
const PLAYBOOK_WORDS = { cloudflare: /Cloudflare/, aws: /AWS/, node: /Node\.js (のサーバ|server)/ }
const PLAYBOOK_SECTIONS = {
  ja: ['作り足すとき', '見本（メモ）を自分の機能に置き換えるとき、触る所', '動きの確かめ（E2E）'],
  en: [
    'Adding features',
    'Files to touch when replacing the sample (notes) with your own feature',
    'Checking behavior (E2E)',
  ],
}
const AWS_SECTIONS = {
  ja: { job: '仕事を足すとき', remove: '見本を外すとき' },
  en: { job: 'When you add a job', remove: 'Removing the samples' },
}
const titlesOf = (readme) =>
  new Set(
    [...readme.matchAll(/^#{2,4} (.+)$/gm), ...readme.matchAll(/^\*\*(.+?)\*\*:/gm)].map(
      ([, title]) => title,
    ),
  )
const EVERYWHERE = { ja: '## どこでも\n', en: '## Everywhere\n' }

const checkPlan = (dir, { deploy, db, expo, login = 'own' }) => {
  const copy = join(root, `plan-${basename(dir)}`)
  cpSync(dir, copy, { recursive: true })
  const before = snapshot(copy)
  const written = generateIn(copy, 'plan', PLAN_TEXT, '--figma', PLAN_FIGMA)
  assert.equal(written.status, 0, written.stdout + written.stderr)
  assert.deepEqual(pnpmCalls(), [], 'pnpm g plan は pnpm を流さない')
  const after = snapshot(copy)
  assert.deepEqual(
    Object.keys(after).filter((path) => !(path in before)),
    ['docs/plan.md'],
    'pnpm g plan が作るのは docs/plan.md だけ',
  )
  assert.deepEqual(
    Object.keys(before).filter((path) => after[path] !== before[path]),
    [],
    'pnpm g plan は、ほかのファイルを変えない',
  )
  const plan = after['docs/plan.md']
  for (const line of [
    `- 公開先: ${PLAN_DEPLOYS[deploy]}`,
    `- DB: ${PLAN_DBS[db]}`,
    `- スマホのアプリ: ${expo ? 'あり' : 'なし'}`,
    `- ログイン: ${PLAN_LOGINS[login]}`,
  ])
    assert.ok(plan.includes(`\n${line}\n`), `docs/plan.md の土台: ${line}`)
  assert.ok(plan.includes(`\n${PLAN_FENCE}\n${PLAN_TEXT}\n${PLAN_FENCE}\n`), '渡した文は、そのまま')
  assert.ok(plan.includes(`\n<${PLAN_FIGMA}>\n`), 'Figma の URL')
  const again = generateIn(copy, 'plan', PLAN_TEXT)
  assert.equal(again.status, 1, 'docs/plan.md がもうあるときは止まる')
  assert.ok(again.stderr.includes(MESSAGES.ja.genExistsHint), '消してから流し直すと言う')
  assert.deepEqual(snapshot(copy), after, 'もうあるときは、何も書かずに止まる')
  rmSync(join(copy, 'docs/plan.md'))
  const without = generateIn(copy, 'plan', PLAN_TEXT)
  assert.equal(without.status, 0, without.stdout + without.stderr)
  assert.ok(
    readText(copy, 'docs/plan.md').includes(`\n${MESSAGES.ja.planDesignNone}\n`),
    'Figma の URL が無いとき',
  )
  rmSync(join(copy, 'docs/plan.md'))
  for (const [cwd, args] of [
    ...REFUSED_PLANS.map((refused) => [copy, refused]),
    [join(copy, 'apps'), ['予約']],
  ]) {
    assert.equal(generateIn(cwd, 'plan', ...args).status, 1, args.join(' '))
    assert.deepEqual(snapshot(copy), before, `${args.join(' ')}: 何も書かずに止まる`)
  }
  rmSync(copy, { recursive: true, force: true })
}

const checkEnglishPlan = (dir) => {
  const copy = join(root, 'plan-english')
  cpSync(dir, copy, { recursive: true })
  const written = generateIn(copy, 'plan', PLAN_TEXT)
  assert.equal(written.status, 0, written.stdout + written.stderr)
  const plan = readText(copy, 'docs/plan.md')
  assert.ok(plan.startsWith('# Plan\n'), '英語のアプリの docs/plan.md は、--lang ja を付けても英語')
  assert.doesNotMatch(plan.replace(PLAN_TEXT, ''), JAPANESE)
  rmSync(copy, { recursive: true, force: true })
}

const checkPlaybook = (dir, deploy, language = 'ja') => {
  const playbook = readText(dir, 'docs/playbook.md')
  const lines = playbook.split('\n')
  assert.ok(lines.length <= 30, `docs/playbook.md は 30 行くらいまで（いま ${lines.length} 行）`)
  const readmeTitles = titlesOf(readText(dir, 'README.md'))
  const deploys = language === 'ja' ? DEPLOY_SECTIONS : ENGLISH_DEPLOY_SECTIONS
  const aws = AWS_SECTIONS[language]
  for (const title of [
    ...PLAYBOOK_SECTIONS[language],
    deploys[deploy],
    ...(deploy === 'aws' ? [aws.job] : []),
  ]) {
    assert.ok(playbook.includes(title), `docs/playbook.md が README の「${title}」を指す`)
    assert.ok(readmeTitles.has(title), `docs/playbook.md が指す README の「${title}」`)
  }
  if (deploy === 'aws')
    assert.ok(readmeTitles.has(aws.remove), `README の見本の節が指す「${aws.remove}」`)
  const everywhere = readText(dir, RULES).split(EVERYWHERE[language])[1]?.split('\n## ')[0] ?? ''
  assert.ok(
    everywhere
      .split('\n')
      .some((line) => line.includes('docs/plan.md') && line.includes('docs/playbook.md')),
    'docs/rules.md の「どこでも」に、docs/plan.md があるときは docs/playbook.md のとおりに進める、の行がある',
  )
  assert.ok(!lines.some((line) => TAGGED_LINE.test(line)), 'docs/playbook.md に行の印が残らない')
  assert.equal(
    lines.filter((line) => line.startsWith('5. ')).length,
    1,
    'docs/playbook.md の「公開する」は、公開先の分の 1 つだけ',
  )
  for (const [name, word] of Object.entries(PLAYBOOK_WORDS))
    assert.equal(word.test(lines.join('\n')), name === deploy, `docs/playbook.md の ${name} の話`)
}

const checkPlanHeadings = () => {
  for (const language of LANGUAGES) {
    const file = language === 'ja' ? 'playbook.md' : 'playbook.en.md'
    const playbook = readText(HERE, 'template', 'docs', file)
    for (const heading of PLAN_HEADINGS[language]) {
      assert.ok(
        MESSAGES[language].planTemplate.includes(`\n## ${heading}\n`),
        `docs/plan.md の節 ${heading}（${language}）`,
      )
      assert.ok(
        playbook.includes(PLAYBOOK_QUOTES[language](heading)),
        `docs/playbook.md が指す節 ${heading}（${language}）`,
      )
    }
  }
}

const checkPlanFormat = async () => {
  for (const language of LANGUAGES) {
    const work = workdir(`plan-format-${language}`)
    createWith(language, work, 'my-app', '--no-expo')
    const dir = join(work, 'my-app')
    const written = generateIn(dir, 'plan', PLAN_TEXT, '--figma', PLAN_FIGMA)
    assert.equal(written.status, 0, written.stdout + written.stderr)
    assert.deepEqual(
      await formatProblemsOf(dir, (label) => label === 'docs/plan.md'),
      [],
      `docs/plan.md の整形（${language}）`,
    )
  }
}

const checkGeneratorPackage = (dir, lang = 'ja') => {
  const { name, version } = readJson(HERE, 'package.json')
  const pkg = readJson(dir, 'package.json')
  assert.equal(pkg.scripts.g, `${name} g --lang ${lang}`, 'g のスクリプト（作ったときの言語つき）')
  assert.equal(pkg.devDependencies[name], version, 'ぴったりの版')
}

const checkNoE2e = (dir, files) => {
  assert.ok(!existsSync(join(dir, 'e2e')))
  assert.equal(readJson(dir, 'package.json').scripts['e2e:web'], undefined)
  assert.doesNotMatch(readText(dir, 'pnpm-workspace.yaml'), /e2e/)
  assert.doesNotMatch(textOf(files), /@playwright\/test/)
  assert.ok(
    readText(dir, 'eslint.config.mjs').includes("'local/test-ids': ['error', 'data-testid']"),
  )
  for (const file of ['README.md', RULES])
    assert.ok(readText(dir, file).includes('画面を通す確かめの見本は入っ'), `${file}: E2E の節`)
}

const checkGates = (dir) => {
  assert.match(readJson(dir, 'package.json').scripts.lint, / --max-warnings 0$/)
  assert.equal(readJson(dir, 'apps/web/tsconfig.json').extends, '../../tsconfig.base.json')
  const preCommit = readText(dir, '.husky/pre-commit')
  assert.match(preCommit, /^if ! pnpm typecheck; then\n {2}echo "型のエラーがあります/m)
  assert.match(preCommit, /pnpm --filter @app\/api db:generate/)
  assert.match(preCommit, /No schema changes/)
  assert.match(preCommit, /AKIA\[0-9A-Z\]\{16\}/)
  const eslint = readText(dir, 'eslint.config.mjs')
  for (const word of ['no-restricted-imports', 'hono/client', 'drizzle-orm'])
    assert.ok(eslint.includes(word), `eslint.config.mjs に ${word}`)
}

const checkTerraform = (dir) => {
  const terraform = textOf(filesOf(join(dir, 'infra')).filter((file) => file.endsWith('.tf')))
  assert.doesNotMatch(
    terraform,
    /skip_(credentials|metadata|region|requesting)|use_path_style|\bendpoints\s*\{/,
    '.tf に、手元だけの設定を書かない',
  )
  for (const name of ['server', 'jobs'])
    assert.match(
      readText(dir, `infra/${name}.tf`),
      new RegExp(`source_dir\\s*=\\s*"[^"]*/dist/aws/lambda/${name}"`),
      `infra/${name}.tf の zip は、dist/aws/lambda/${name} の 1 フォルダだけ（Lambda を足しても、サーバが作りかわらないように）`,
    )
  assert.match(
    readText(dir, 'apps/server/build.aws.mjs'),
    /globSync\('src\/lambda\/\*\.ts'\)/,
    'build.aws.mjs が、src/lambda の中の .ts を入口にする',
  )
  assert.doesNotMatch(
    readText(dir, 'apps/server/src/lambda/server.ts'),
    /JOBS_TOPIC_ARN|client-sns/,
    '仕事を頼む所（SNS に出す所）は、apps/api/src/jobs/client.ts に寄せる',
  )
  for (const name of ['domain', 'jobs_topic_arn', 'server_secret'])
    assert.match(
      readText(dir, 'infra/outputs.tf'),
      new RegExp(`^output "${name}" \\{$`, 'm'),
      `infra/outputs.tf の ${name}（tools/aws-local.mjs が、手元の AWS の判定・DB の接続・pnpm dev の環境変数に読む）`,
    )
  assert.match(
    readText(dir, 'infra/database.tf'),
    /^\s+deletion_protection\s+= true$/m,
    '本物の DB は、削除から守る（消すときは、先に外す）',
  )
}

const checkBootstrap = (dir) => {
  const template = readText(dir, 'infra/bootstrap.yaml')
  assert.match(
    template,
    /^\s+token\.actions\.githubusercontent\.com:sub: !Sub repo:\$\{GitHubRepository\}:ref:refs\/heads\/main$/m,
    '公開用の役割は、このリポジトリの main からだけ使える',
  )
  for (const word of [
    'AdministratorAccess',
    'Status: Enabled',
    'SSEAlgorithm: AES256',
    'BlockPublicAcls: true',
    'DeletionPolicy: Retain',
  ])
    assert.ok(template.includes(word), `infra/bootstrap.yaml に ${word}`)
  const outputs = template.split(/^Outputs:\n/m)[1] ?? ''
  for (const name of ['AWS_ROLE_ARN', 'TF_STATE_BUCKET', 'AWS_REGION'])
    assert.ok(outputs.includes(name), `infra/bootstrap.yaml の出力が ${name} を言う`)
}

const JOB_LINES = /jobs|\$post|\.catch|logFailure/

const checkJobs = (dir) => {
  assert.deepEqual(
    Object.keys(readJson(dir, 'apps/api/package.json').exports),
    ['.', './auth', './db', './limits', './jobs'],
    'apps/api/package.json の exports に ./jobs が足される（元の口は残る）',
  )
  const notes = readText(dir, 'apps/api/src/routes/notes.ts')
  assert.match(notes, /jobs\.notes\.archive\s*\.\$post\(/, 'routes/notes.ts が、仕事を頼む')
  assert.deepEqual(
    notes.split('\n').filter((line) => !JOB_LINES.test(line)),
    readText(HERE, 'template/apps/api/src/routes/notes.ts').split('\n'),
    'AWS の routes/notes.ts は、template の notes.ts に、仕事を頼む行を足しただけ',
  )
}

const checkDeployFiles = (dir, deploy) => {
  for (const path of new Set(Object.values(DEPLOY_FILES).flat()))
    assert.equal(
      existsSync(join(dir, path)),
      DEPLOY_FILES[deploy].includes(path),
      `${deploy}: ${path}`,
    )
}

const checkDeployScripts = (dir, deploy, db) => {
  const scriptsOf = (...path) => readJson(dir, ...path, 'package.json').scripts
  for (const [scripts, names, label] of [
    [scriptsOf(), ROOT_SCRIPTS, 'ルート'],
    [scriptsOf('apps', 'api'), API_SCRIPTS, 'apps/api'],
    [scriptsOf('apps', 'web'), WEB_SCRIPTS, 'apps/web'],
  ])
    for (const name of names) assert.ok(scripts[name], `${label} の ${name}`)
  const rootScripts = scriptsOf()
  for (const [other, names] of Object.entries(DEPLOY_SCRIPTS))
    for (const name of names)
      assert.equal(name in rootScripts, other === deploy, `${deploy}: ${name}`)
  if (deploy === 'cloudflare' && db === 'sqlite')
    assert.ok(!('db:migrate:remote' in scriptsOf('apps', 'api')), 'apps/api の db:migrate:remote')
  const passed = readJson(dir, 'turbo.json').globalPassThroughEnv ?? []
  for (const name of TELEMETRY_VARIABLES)
    assert.equal(
      passed.includes(name),
      deploy === 'cloudflare',
      `${deploy}: turbo.json の globalPassThroughEnv の ${name}`,
    )
}

const checkCloudflarePackages = (dir, files, deploy) => {
  for (const file of files.filter(isPackageJson)) {
    const pkg = readJson(file)
    const names = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })
    const label = relative(dir, file)
    for (const name of CLOUDFLARE_PACKAGES)
      if (deploy !== 'cloudflare') assert.ok(!names.includes(name), `${label} に ${name}`)
      else if (['apps/api', 'apps/web'].includes(dirname(label)))
        assert.ok(names.includes(name), `${label} に ${name} が無い`)
  }
}

const checkWithoutCloudflare = (label, file) => {
  assert.ok(!NOT_CLOUDFLARE.test(label), `${label} は Cloudflare のファイルです`)
  const line = readText(file)
    .split('\n')
    .find((text) => NOT_CLOUDFLARE.test(text))
  assert.ok(line === undefined, `${label} に Cloudflare の言葉: ${line?.trim().slice(0, 100)}`)
}

const checkNoCloudflare = (dir, files) => {
  for (const file of files) checkWithoutCloudflare(`${basename(dir)}/${relative(dir, file)}`, file)
}

const checkCloudflareConfigs = (dir, name, db) => {
  const today = new Date().toISOString().slice(0, 10)
  for (const app of ['api', 'web']) {
    const config = readText(dir, 'apps', app, 'cloudflare.config.ts')
    assert.equal(config.match(/worker: \{\s*name: '([^']+)'/)?.[1], `${name}-${app}`, app)
    const date = config.match(/compatibilityDate: '([^']+)'/)?.[1]
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/, app)
    assert.ok(date <= today, app)
    assert.ok(!existsSync(join(dir, 'apps', app, 'wrangler.jsonc')), app)
  }
  if (db === 'sqlite')
    for (const file of ['apps/api/cloudflare.config.ts', 'apps/api/package.json'])
      assert.ok(readText(dir, file).includes(LOCAL_D1_ID), file)
}

const hasPglite = ({ deploy, db }) => db === 'postgres' && deploy !== 'aws'

const README_VARIANTS = [
  ['例外が 1 つあります。`.env` の `BETTER_AUTH_URL`', ({ deploy }) => deploy !== 'cloudflare'],
  ['下の「DB」の節の「手元の DB」にあります', hasPglite],
  ['手元の PostgreSQL が使う 54320 番も', hasPglite],
  [
    '下の「AWS に公開する」の節の「手元の DB（Floci の RDS）」にあります',
    ({ deploy }) => deploy === 'aws',
  ],
  [
    '下の「Cloudflare の DB（D1）」の節の「手元の DB」にあります',
    ({ deploy, db }) => deploy === 'cloudflare' && db === 'sqlite',
  ],
  [
    '下の「Node.js のサーバで公開する」の節の「Node.js のサーバでの DB」にあります',
    ({ deploy, db }) => deploy === 'node' && db === 'sqlite',
  ],
  ['http://localhost:<API_PORT の番号>/api/health', ({ deploy }) => deploy === 'cloudflare'],
  ['http://localhost:<WEB_PORT の番号>/api/health', ({ deploy }) => deploy !== 'cloudflare'],
  ['下の「AWS に公開する」の節の「見本を外すとき」にあります', ({ deploy }) => deploy === 'aws'],
]

const OTHER_DB_WORDS = { postgres: /SQLite|libSQL|\bD1\b/, sqlite: /PostgreSQL|Hyperdrive/ }

const nodeVersionsIn = (readme) => [
  ...new Set(
    [...readme.matchAll(/Node\.js (?:は )?(\d+(?:\.\d+)?) 以上/g)].map(([, version]) => version),
  ),
]

const checkReadmeVariants = (readme, { deploy, db }) => {
  const where = `${deploy}-${db}`
  for (const [text, applies] of README_VARIANTS)
    assert.equal(readme.includes(text), applies({ deploy, db }), `${where}: README の ${text}`)
  assert.deepEqual(
    nodeVersionsIn(readme),
    [NODE_MAJOR],
    `${where}: README の Node.js の版は、どの公開先でも、1 つだけで、NODE_MAJOR と同じ`,
  )
  assert.ok(
    !readme.split('\n').some((line) => TAGGED_LINE.test(line)),
    `${where}: README に、行の印が残っていない`,
  )
  assert.equal(
    /pglite|54320/i.test(readme),
    hasPglite({ deploy, db }),
    `${where}: README の PGlite の話`,
  )
  assert.doesNotMatch(readme, OTHER_DB_WORDS[db], `${where}: README に、選ばなかった DB の話`)
  assert.ok(
    readme.includes('止めるときは、`pnpm dev` を動かしているターミナルで Ctrl+C を押します'),
  )
  const titles = titlesOf(readme)
  const pointer = readme.split('\n').find((line) => line.startsWith('- DB の手元での動き方は、'))
  assert.ok(pointer, `${where}: README に、手元の DB への指し先が無い`)
  for (const [, section] of pointer.matchAll(/「([^」]+)」/g))
    assert.ok(titles.has(section), `${where}: README が指す「${section}」が、見出しに無い`)
}

const checkReadme = (dir, deploy, name, db) => {
  const readme = readText(dir, 'README.md')
  checkReadmeVariants(readme, { deploy, db })
  assert.match(readme, /pnpm-lock\.yaml/)
  assert.ok(readme.startsWith(`# ${name}\n\n（`), 'README の先頭は、題と、1 行の説明の置き場所')
  assert.deepEqual(
    [...readme.matchAll(/^## (.+)$/gm)].slice(0, 6).map(([, heading]) => heading),
    [
      '手元で動かす',
      'よく使うコマンド',
      'AI に任せるとき',
      'できること',
      'テンプレートについて',
      '入っているもの',
    ],
  )
  assert.ok(readme.includes('git push -u origin main'), 'README の「GitHub に上げる」')
  for (const [other, section] of Object.entries(DEPLOY_SECTIONS))
    assert.equal(readme.includes(section), other === deploy, `${deploy}: README の「${section}」`)
}

const firstDifference = (actual, expected) => {
  const lines = actual.split('\n')
  const formatted = expected.split('\n')
  const found = lines.findIndex((line, index) => line !== formatted[index])
  const at = found === -1 ? lines.length : found
  const now = lines[at] ?? ''
  const next = formatted[at] ?? ''
  let column = 0
  while (column < Math.min(now.length, next.length) && now[column] === next[column]) column++
  const show = (line, exists) =>
    exists ? JSON.stringify(line.slice(Math.max(0, column - 30), column + 50)) : '(行なし)'
  return `${at + 1} 行目 ${column + 1} 文字目から違う。いま ${show(now, at < lines.length)} 整形後 ${show(next, at < formatted.length)}`
}

const formatProblemsOf = async (dir, only) => {
  const { default: config } = await import(pathToFileURL(join(dir, 'prettier.config.mjs')).href)
  const options = { ...config }
  for (const key of PLUGIN_OPTIONS) delete options[key]
  const ignorePath = join(dir, '.prettierignore')
  const problems = []
  for (const file of filesOf(dir).filter((path) => FORMATTED_FILES.test(path))) {
    if (only && !only(relative(dir, file))) continue
    if ((await prettier.getFileInfo(file, { ignorePath, resolveConfig: false })).ignored) continue
    const text = readText(file)
    const where = relative(dir, file)
    let formatted
    try {
      formatted = await prettier.format(text, { ...options, filepath: file })
    } catch (error) {
      problems.push(`${where} を Prettier が読めない（${error.message.split('\n')[0]}）`)
      continue
    }
    if (formatted !== text)
      problems.push(
        `${where} が、プロジェクトの Prettier の決まりと違う（${firstDifference(text, formatted)}）`,
      )
  }
  return problems
}

const checkFormatted = async (dir, label) => {
  const [problem] = await formatProblemsOf(dir)
  if (problem) assert.fail(`${label}: ${problem}`)
}

const checkScore = (dir) => {
  assert.equal(
    readText(dir, 'tools/score.mjs'),
    readText(HERE, 'template/tools/score.mjs'),
    'tools/score.mjs',
  )
  const { scripts, devDependencies } = readJson(dir, 'package.json')
  assert.equal(scripts.score, 'node tools/score.mjs')
  assert.equal(devDependencies.jscpd, readJson(HERE, 'template/package.json').devDependencies.jscpd)
  for (const file of [RULES, 'README.md'])
    assert.ok(readText(dir, file).includes('pnpm score'), `${file} の pnpm score`)
}

const loginForms = (expo) => [
  { file: 'apps/web/src/components/login-form.tsx', label: '<FormField' },
  ...(expo
    ? [
        {
          file: 'apps/mobile/components/login-form.tsx',
          label: '<Text style={styles.label}>{label}</Text>',
        },
      ]
    : []),
]

const checkLoginLabels = (dir, expo) => {
  for (const { file, label } of loginForms(expo)) {
    const form = readText(dir, file)
    assert.ok(form.includes(label), `${file}: 入力欄にラベル`)
    for (const key of ['email', 'password'])
      assert.ok(form.includes(`label={t('auth.login.${key}')}`), `${file}: ${key} のラベル`)
    assert.ok(!form.includes("placeholder={t('auth."), `${file}: placeholder に文言を入れない`)
  }
  assert.ok(
    readText(dir, 'apps/web/src/components/form-field.tsx').includes('<label htmlFor={id}'),
    'FormField がラベルを描く',
  )
}

const ONCE_SCREENS = {
  'login-form.tsx': /\bonce\(\(done\) =>/,
  'notes.tsx': /\bform\.submit\(\(done\) =>/,
}

const checkScreenRules = (dir, screens = Object.keys(ONCE_SCREENS)) => {
  for (const file of screens)
    assert.match(
      readText(dir, 'apps/web/src/components', file),
      ONCE_SCREENS[file],
      `${file}: 書き込みの送信は useOnce を通す`,
    )
  assert.match(
    readText(dir, 'apps/web/src/lib/draft.ts'),
    /\bonce\(start\)/,
    'lib/draft.ts: 足す・直すの送信は useOnce を通す',
  )
  for (const file of filesOf(join(dir, 'apps/web/src')).filter(
    (path) => /\.tsx?$/.test(path) && basename(path) !== 'keys.ts',
  ))
    assert.doesNotMatch(
      readText(file),
      /event\.key ===/,
      `${relative(dir, file)}: キーは lib/keys.ts の pressed で見る`,
    )
}

const checkSharedParts = (dir) => {
  const root = readText(dir, 'apps/web/src/routes/__root.tsx')
  assert.ok(
    root.includes("{ rel: 'icon', type: 'image/svg+xml', href: APP_MARK_HREF }"),
    'タブの印',
  )
  assert.ok(!root.includes("'data:,'"), '空のタブの印')
  const index = readText(dir, 'apps/api/src/index.ts')
  assert.ok(index.includes('app.onError('), 'エラーは app.onError で受ける')
  assert.ok(index.includes("logFailure('api failed', error)"), '失敗の記録は logFailure を通す')
  assert.doesNotMatch(index, /console\./, 'index.ts に console が直に無い')
  assert.match(readText(dir, 'apps/api/src/routes/schemas.ts'), /c\.json\(\{ errors: /, 'badInput')
  assert.doesNotMatch(readText(dir, 'packages/rpc/src/index.ts'), /\bFieldError\b/)
  assert.match(
    readText(dir, 'packages/i18n/src/locales/en/index.ts'),
    /satisfies Shape<typeof ja>/,
    'en の形が ja と合わないと、型で落ちる',
  )
  assert.match(
    readText(dir, 'apps/web/src/routes/__root.tsx'),
    /<body className="[^"]*\[word-break:auto-phrase\]/,
  )
  const query = readText(dir, 'packages/rpc/src/query.tsx')
  assert.equal(
    query.match(/networkMode: 'always'/g)?.length,
    2,
    'オフラインで溜めない: 読み込みも書き込みも networkMode: always',
  )
  assert.ok(query.includes('new MutationCache('), '書き込みの失敗は MutationCache で受ける')
  assert.ok(
    readText(dir, 'apps/web/src/router.tsx').includes('setWriteErrorHandler('),
    '書き込みの失敗の知らせを登録する',
  )
  for (const file of ['addNote.ts', 'deleteNote.ts'])
    assert.ok(
      readText(dir, 'packages/rpc/src/features/notes', file).includes('meta: INLINE_ERROR'),
      `${file}: 画面の中に理由を出す書き込みは INLINE_ERROR`,
    )
  assert.match(readText(dir, 'apps/web/src/lib/layout.ts'), /max-w-3xl/, 'ヘッダーと本文の幅')
  for (const file of ['routes/_app.tsx', 'components/app-header.tsx'])
    assert.ok(readText(dir, 'apps/web/src', file).includes('PAGE_WIDTH'), `${file}: PAGE_WIDTH`)
  assert.match(
    readText(dir, 'apps/web/src/components/submit-button.tsx'),
    /disabled=\{disabled \|\| !hydrated\}/,
    '送信ボタンは、画面が動き出すまで押せない',
  )
}

const checkRequestLanguage = (dir) => {
  const i18n = readText(dir, 'packages/i18n/src/index.ts')
  assert.match(i18n, /i18nOfRequest[\s\S]*cloneInstance\(/, 'リクエストごとの複製を作る')
  assert.equal(i18n.match(/\.changeLanguage\(/g)?.length, 1, '共有の言語を切り替えるのは 1 か所')
  const root = readText(dir, 'apps/web/src/routes/__root.tsx')
  assert.ok(root.includes("Vary: 'Accept-Language'"), '__root.tsx に Vary: Accept-Language')
  assert.ok(root.includes('<html lang={i18n.language}'), '<html lang> はリクエストの言語')
}

const checkPortsInOnePlace = (dir, files) => {
  for (const file of files) {
    const label = relative(dir, file).split(sep).join('/')
    if (label === LIMITS || PORT_EXEMPT.test(label)) continue
    const line = readText(file)
      .split('\n')
      .find((text) => PORT_LITERAL.test(text))
    assert.ok(
      line === undefined,
      `${label} に、ポートの番号が直に書いてある（${LIMITS} の 1 か所にする）: ${line?.trim().slice(0, 100)}`,
    )
  }
}

const checkDevPorts = (dir, { deploy, expo, name, platform }) => {
  const web = readText(dir, 'apps/web/vite.config.ts')
  assert.match(web, /from '@app\/api\/limits'/)
  assert.match(web, /strictPort: true/)
  assert.equal(readJson(dir, 'apps/web/package.json').devDependencies['@app/api'], 'workspace:*')
  assert.match(
    readText(dir, 'packages/rpc/src/client.ts'),
    /import \{ API_PORT \} from '@app\/api\/limits'/,
  )
  if (!platform)
    assert.match(
      readText(dir, 'apps/api/src/origins.ts'),
      /import \{ API_PORT \} from '\.\/limits'/,
    )
  if (deploy === 'cloudflare') {
    const api = readText(dir, 'apps/api/vite.config.ts')
    assert.match(api, /from '@app\/api\/limits'/)
    assert.match(api, /strictPort: true/)
    assert.equal(
      readJson(dir, 'apps/web/package.json').scripts['build:local'],
      'LOCAL_BUILD=1 cf build',
    )
    assert.match(web, /process\.env\.LOCAL_BUILD/)
    assert.match(web, /preview: \{ port: CLOUDFLARE_PREVIEW_PORT, strictPort: true \}/)
    assert.match(
      readText(dir, LIMITS),
      /^export const CLOUDFLARE_PREVIEW_PORT = WEB_PORT \+ \d+$/m,
      'preview の番号は limits.ts にある',
    )
  } else {
    assert.match(web, /process\.env\.API_PORT \?\? API_PORT/)
    assert.match(readText(dir, 'apps/api/src/dev.ts'), /process\.env\.API_PORT \|\| API_PORT/)
  }
  if (deploy === 'node')
    assert.match(readText(dir, 'apps/server/src/node.ts'), /process\.env\.PORT \|\| WEB_PORT/)
  if (platform) return
  const auth = readText(dir, 'apps/api/src/auth.ts')
  assert.ok(auth.includes(`cookiePrefix: '${name}'`), 'auth.ts の cookiePrefix')
  if (expo)
    assert.ok(
      readText(dir, 'apps/mobile/lib/auth-client.ts').includes(`cookiePrefix: '${name}'`),
      'スマホの cookiePrefix',
    )
  for (const file of ['ja', 'en'])
    assert.match(readText(dir, `packages/i18n/src/locales/${file}/rpc.ts`), /^ {2}server:/m)
  assert.match(readText(dir, 'apps/web/src/routes/_app.tsx'), /sessionFailure\(error\)/)
}

const SAMPLE_HEADING = '## 見本（メモ）を自分の機能に置き換えるとき、触る所\n'

const AGENTS_KEY_POINTS = [/RPC|フック|hook/i, /model|DB|Drizzle/i, /認証|ログイン|auth|require/i]

const rulesBulletsOf = (markdown) => {
  const bullets = []
  let depth = 0
  for (const line of markdown.split('\n')) {
    const heading = /^(#{1,6})\s+(.*)/.exec(line)
    if (heading) {
      if (heading[1].length <= depth) depth = 0
      if (!depth && /コード規約|決まり|規約|rules|conventions/i.test(heading[2]))
        depth = heading[1].length
    } else if (depth && /^\s*([-*+]|\d+\.)\s/.test(line)) bullets.push(line)
  }
  return bullets.join('\n')
}

const emptySectionsOf = (markdown) => {
  let fenced = false
  const lines = markdown.split('\n').map((line) => {
    if (/^\s*```/.test(line)) fenced = !fenced
    return fenced || /^\s*```/.test(line) ? '(code)' : line
  })
  const headings = lines.flatMap((line, at) => {
    const found = /^(#{1,6}) /.exec(line)
    return found ? [{ at, level: found[1].length }] : []
  })
  return headings
    .filter(({ at, level }) => {
      const next = lines.slice(at + 1).find((line) => line.trim() !== '')
      const nextHeading = next === undefined ? undefined : /^(#{1,6}) /.exec(next)
      return next === undefined || (nextHeading !== null && nextHeading[1].length <= level)
    })
    .map(({ at }) => lines[at])
}

const checkAgents = (dir, language = 'ja') => {
  assert.equal(readText(dir, 'CLAUDE.md'), '@AGENTS.md\n', 'CLAUDE.md は @AGENTS.md の 1 行')
  const agents = readText(dir, 'AGENTS.md')
  const length = [...agents].length
  assert.ok(
    length <= AGENTS_MAX_CHARS[language],
    `AGENTS.md（${language}）は ${AGENTS_MAX_CHARS[language]} 字まで（いま ${length} 字。くわしい決まりは docs/rules.md へ）`,
  )
  const bullets = rulesBulletsOf(agents)
  for (const point of AGENTS_KEY_POINTS)
    assert.match(
      bullets,
      point,
      `AGENTS.md の「決まり」の箇条書きに、tools/score.mjs の要所 ${point}`,
    )
  for (const file of ['AGENTS.md', RULES])
    assert.deepEqual(emptySectionsOf(readText(dir, file)), [], `${file} に、中身の無い節が無い`)
}

const checkSampleList = (dir, expo, heading = SAMPLE_HEADING) => {
  const section = readText(dir, 'README.md').split(heading)[1]?.split('\n## ')[0]
  assert.ok(section, 'README.md に、見本を置き換えるとき触る所の一覧がある')
  assert.ok(
    readText(dir, RULES).includes(heading.slice(3, -1)),
    'docs/rules.md が、README の見本を置き換えるとき触る所の節を指す',
  )
  const paths = [...section.matchAll(/`((?:apps|packages)\/[^`\s]+)`/g)].map(([, path]) => path)
  assert.ok(paths.length >= 15, '一覧のファイルの数')
  for (const path of paths) assert.ok(existsSync(join(dir, path)), `一覧の ${path}`)
  assert.equal(section.includes('apps/mobile/'), expo, '一覧のスマホアプリ')
  assert.ok(
    section.split('\n').filter((line) => line.startsWith('- ')).length <= 10,
    '一覧は 10 行まで',
  )
}

const checkDi = (dir) => {
  const container = readText(dir, 'apps/api/src/container.ts')
  assert.match(container, /declareScopeInputs<\{ env: Bindings \}>\(\)/, 'container.ts: 入力は env')
  assert.match(container, /registerFactory\('notes', /, 'container.ts: notes を登録する')
  const { dependencies } = readJson(dir, 'apps/api/package.json')
  assert.ok(dependencies['@inferdi/inferdi'], 'InferDI の依存')
  assert.equal(dependencies['@inferdi/hono'], undefined, 'InferDI の Hono 用の部品は使わない')
  assert.match(
    readText(dir, 'apps/api/src/index.ts'),
    /app\.use\('\/api\/\*', withScope\)/,
    'index.ts: スコープのつなぎ',
  )
  assert.match(
    readText(dir, 'eslint.config.mjs'),
    /group: \['\*\*\/models\/\*'\]/,
    'ESLint: ルートから model を直に import しない',
  )
  for (const file of filesOf(join(dir, 'apps/api/src/routes')))
    assert.doesNotMatch(
      readText(file),
      /from '\.\.\/models\//,
      `${relative(dir, file)}: ルートは model を c.var.di で受け取る`,
    )
  for (const file of [RULES, 'README.md'])
    assert.ok(readText(dir, file).includes("c.var.di.get('"), `${file}: 依存の受け取り方`)
}

const checkServerWithoutText = (dir) => {
  for (const file of ['routes/notes.ts', 'routes/schemas.ts', 'index.ts'])
    assert.doesNotMatch(
      readText(dir, 'apps/api/src', file),
      /[\u3040-\u30ff\u4e00-\u9fff]/,
      `${file}: 入力の間違いの文は、サーバで作らない`,
    )
}

const checkEnvRecovery = (dir, { deploy }) => {
  const path = deploy === 'cloudflare' ? 'apps/api/.dev.vars' : '.env'
  const [, script, file, ...fixed] = readJson(dir, 'apps/api/package.json').scripts[
    'dev:env'
  ].split(' ')
  assert.equal(file, path)
  const ensure = () =>
    spawnSync(process.execPath, [join(dir, 'apps/api', script), file, ...fixed], {
      cwd: join(dir, 'apps/api'),
      env,
      encoding: 'utf8',
    })
  const original = envOf(dir, path)
  rmSync(join(dir, path))
  const created = ensure()
  assert.equal(created.status, 0, created.stderr)
  assert.equal(
    created.stdout,
    `${path} が無かったので、手元用の秘密の値で作りました（git には入りません）\n`,
  )
  const recreated = envOf(dir, path)
  assert.deepEqual(
    Object.keys(recreated),
    Object.keys(original).filter((key) => key !== 'POSTGRES_PASSWORD'),
  )
  assert.equal(recreated.BETTER_AUTH_URL, original.BETTER_AUTH_URL)
  assert.match(recreated.BETTER_AUTH_SECRET, RANDOM_VALUES.BETTER_AUTH_SECRET)
  assert.notEqual(recreated.BETTER_AUTH_SECRET, original.BETTER_AUTH_SECRET)
  assert.equal(statSync(join(dir, path)).mode & 0o777, 0o600, `${path} の権限`)
  secrets.push(recreated.BETTER_AUTH_SECRET)
  const again = ensure()
  assert.equal(again.status, 0, again.stderr)
  assert.equal(again.stdout, '')
  assert.deepEqual(envOf(dir, path), recreated)
  if (!('BETTER_AUTH_URL' in original)) return
  const limits = join(dir, LIMITS)
  const before = readText(limits)
  writeFileSync(limits, before.replace(/WEB_PORT = \d+/, 'WEB_PORT = 4321'))
  rmSync(join(dir, path))
  assert.equal(ensure().status, 0)
  assert.equal(envOf(dir, path).BETTER_AUTH_URL, 'http://localhost:4321')
  writeFileSync(limits, before)
  rmSync(join(dir, path))
  assert.equal(ensure().status, 0)
  assert.equal(envOf(dir, path).BETTER_AUTH_URL, original.BETTER_AUTH_URL)
}

const HONO_CLI = '@hono/cli'
const HONO_CLI_HEADINGS = {
  ja: '\n## サーバを起こさずに確かめる\n',
  en: '\n## Check without starting the server\n',
}
const HONO_CLI_WORDS = {
  sqlite: ['db:migrate:local', '.cloudflare/state', '/api/auth/sign-up/email'],
  postgres: ['drizzle-kit migrate', 'DATABASE_URL', '-e pg', '/api/auth/sign-up/email'],
  platform: ['db:migrate:local', 'PLATFORM_API_PORT', 'GET /api/session'],
}

const checkHonoCli = (dir, { deploy, db, platform }, language = 'ja') => {
  const cloudflare = deploy === 'cloudflare'
  const where = `${deploy}-${db}${platform ? '-platform' : ''}（${language}）`
  const heading = HONO_CLI_HEADINGS[language]
  const claude = readText(dir, RULES)
  const readme = readText(dir, 'README.md')
  for (const [file, text] of [
    [RULES, claude],
    ['README.md', readme],
  ])
    assert.equal(
      text.split(heading).length - 1,
      cloudflare ? 1 : 0,
      `${where}: ${file} の ${heading.trim()}`,
    )
  assert.equal(
    readme.includes(`| \`${HONO_CLI}\``),
    cloudflare,
    `${where}: README の表の ${HONO_CLI}`,
  )
  const holders = filesOf(dir)
    .filter(isPackageJson)
    .filter((file) => {
      const pkg = readJson(file)
      return HONO_CLI in { ...pkg.dependencies, ...pkg.devDependencies }
    })
    .map((file) => relative(dir, file).split(sep).join('/'))
  assert.deepEqual(holders, cloudflare ? ['apps/api/package.json'] : [], `${where}: ${HONO_CLI}`)
  if (!cloudflare) return
  const { devDependencies } = readJson(dir, 'apps/api/package.json')
  assert.ok(devDependencies[HONO_CLI], `${where}: ${HONO_CLI} は apps/api の devDependencies`)
  assert.ok(devDependencies.esbuild, `${where}: esbuild（vite の peer を満たす）`)
  const section = [claude, readme].map((text) => text.split(heading)[1].split('\n## ')[0]).join('')
  for (const word of HONO_CLI_WORDS[platform ? 'platform' : db])
    assert.ok(section.includes(word), `${where}: ${heading.trim()} に ${word}`)
  assert.equal(section.includes('/api/auth/'), !platform, `${where}: 自前のログインの流れ`)
}

const checkDbWords = (files, db) => {
  const text = textOf(files.filter((file) => !DB_WORDS_EXEMPT.includes(basename(file))))
  assert.match(text, OWN_DB_WORDS[db])
  assert.doesNotMatch(text, DB_WORDS[db])
}

const checkSyntax = (dir, files) => {
  for (const file of files) {
    const label = relative(dir, file)
    if (file.endsWith('.json')) assert.doesNotThrow(() => JSON.parse(readText(file)), label)
    if (/\.m?js$/.test(file)) {
      const checked = `${label}\0${readText(file)}`
      if (!syntaxChecked.has(checked)) {
        execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' })
        syntaxChecked.add(checked)
      }
    }
  }
}

const checkProject = (
  dir,
  { name, expo, deploy = 'cloudflare', db = 'postgres', dockerDb = false },
) => {
  const files = filesOf(dir).filter((file) => !SECRET_FILES.includes(basename(file)))
  checkSyntax(dir, files)
  const text = textOf(files)
  const idText = textOf(files.filter((file) => !isMigrationSnapshot(file)))
  const localD1 = deploy === 'cloudflare' && db === 'sqlite'
  assert.doesNotMatch(text, /my-app/)
  assert.doesNotMatch(text, /\bcdk\b/i, 'CDK の語が無い')
  assert.doesNotMatch(text, /hello/i, '見本のあいさつ（hello）は無い')
  assert.doesNotMatch(text, /[a-z0-9-]\.workers\.dev/i)
  assert.doesNotMatch(localD1 ? idText.replaceAll(LOCAL_D1_ID, '') : idText, ID_LIKE)
  assert.doesNotMatch(text, /メモの上/)
  for (const file of files.filter((path) => basename(path) === '.env.example'))
    assert.doesNotMatch(readText(file), /^\s*#/m, `${relative(dir, file)} にコメントを書かない`)
  assert.ok(!existsSync(join(dir, '_gitignore')))
  assert.ok(!existsSync(join(dir, '.mcp.json')))
  assert.ok(!existsSync(join(dir, '.claude')))
  for (const file of COMMON_FILES) assert.ok(existsSync(join(dir, file)), file)
  for (const path of OWN_LOGIN_PATHS)
    assert.ok(
      existsSync(join(dir, path)),
      `--platform が消す ${path} が、自前のログインのアプリに無い`,
    )
  assert.equal(readJson(dir, 'package.json').name, name)

  checkDeployFiles(dir, deploy)
  checkDeployScripts(dir, deploy, db)
  checkCloudflarePackages(dir, files, deploy)
  if (deploy === 'cloudflare') checkCloudflareConfigs(dir, name, db)
  else checkNoCloudflare(dir, files)
  assert.match(readText(dir, 'apps/web/vite.config.ts'), /VITE_API_URL/)
  checkReadme(dir, deploy, name, db)
  checkAgents(dir)
  checkPlaybook(dir, deploy)
  const rules = readText(dir, RULES)
  assert.equal(rules.includes('--docker-db'), dockerDb, 'docs/rules.md の --docker-db の話')
  assert.equal(rules.includes('pnpm start'), deploy === 'node', 'docs/rules.md の pnpm start の話')
  const web = readJson(dir, 'apps/web/package.json')
  assert.ok(web.devDependencies.shadcn && !web.dependencies.shadcn)
  assert.match(readJson(dir, 'packages/rpc/package.json').peerDependencies.react, /^\^19/)

  if (expo) {
    assert.match(text, /\bexpo\b/)
    for (const file of MOBILE_FILES) assert.ok(existsSync(join(dir, 'apps/mobile', file)), file)
    const { react } = readJson(dir, 'apps/mobile/package.json').dependencies
    assert.equal(web.dependencies.react, react)
    assert.equal(web.dependencies['react-dom'], react)
    const appJson = readJson(dir, 'apps/mobile/app.json').expo
    assert.ok(!('splash' in appJson))
    assert.equal(appJson.scheme, name)
    assert.ok(readText(dir, 'apps/api/src/origins.ts').includes(`'${name}://'`), 'サーバの scheme')
    assert.ok(readJson(dir, 'apps/api/package.json').dependencies['@better-auth/expo'])
  } else {
    assert.ok(!existsSync(join(dir, 'apps/mobile')))
    assert.ok(!('@better-auth/expo' in readJson(dir, 'apps/api/package.json').dependencies))
    assert.doesNotMatch(text, /\bexpo\b|expo_|mobile|スマホ/i)
    const namesIn = (source, pattern) =>
      [...source.matchAll(pattern)].flatMap(([, list]) =>
        list
          .split(',')
          .map((item) => item.trim().replace(/^type /, ''))
          .filter(Boolean),
      )
    const rpcImports = new Set(
      files
        .filter((file) => /\.tsx?$/.test(file) && !relative(dir, file).startsWith('packages/rpc/'))
        .flatMap((file) =>
          namesIn(readText(file), /import\s*(?:type\s*)?\{([^}]*)\}\s*from '@app\/rpc'/g),
        ),
    )
    for (const name of namesIn(readText(dir, 'packages/rpc/src/index.ts'), /export\s*\{([^}]*)\}/g))
      assert.ok(rpcImports.has(name), `スマホなしで、@app/rpc の ${name} を使う所が無い`)
    for (const file of ['extensions', 'settings'])
      assert.doesNotThrow(() => readJson(dir, `.vscode/${file}.json`), file)
    assert.deepEqual(
      readJson(dir, '.vscode/tasks.json').tasks.at(-1).dependsOn,
      ['api', 'web', 'rpc', 'i18n'].map((app) => `${app}: 型検査 (watch)`),
    )
  }
  checkDbWords(files, db)
  checkTargets(dir, name, { deploy, db, dockerDb, expo })
  checkLocalEnv(dir, { deploy, db })
  if (deploy === 'aws') {
    checkTerraform(dir)
    checkBootstrap(dir)
    checkJobs(dir)
  }
  checkComposeEnv(dir)
  if (dockerDb) checkDockerDb(dir)
  checkLocalDb(dir, { deploy, db, dockerDb })
  checkScriptReferences(dir)
  checkHookReferences(dir, files)
  checkShell(dir)
  checkLocalChecks(dir, deploy, db)
  checkNoTests(dir, files)
  checkE2e(dir, { expo, deploy })
  checkGenerate(dir, { db })
  checkPlan(dir, { deploy, db, expo })
  checkGeneratorPackage(dir)
  checkGates(dir)
  checkPortsInOnePlace(dir, files)
  checkDevPorts(dir, { deploy, expo, name })
  checkSampleList(dir, expo)
  checkScore(dir)
  checkLoginLabels(dir, expo)
  checkScreenRules(dir)
  checkSharedParts(dir)
  checkDi(dir)
  assert.ok(existsSync(join(dir, 'apps/web/src/routes/_app/index.tsx')), 'ホーム画面のルート')
  checkRequestLanguage(dir)
  checkServerWithoutText(dir)
  checkHonoCli(dir, { deploy, db })
  checkEnvRecovery(dir, { deploy })
}

const PLATFORM_FILES = [
  '.github/workflows/deploy.yml',
  'apps/api/src/deletedUsers.ts',
  'apps/api/src/models/platformSync.ts',
  'apps/api/src/platform.ts',
  'apps/api/src/plans.ts',
  'apps/api/src/routes/me.ts',
  'apps/api/src/routes/plans.ts',
  'apps/api/src/user.ts',
  'apps/web/src/components/landing-page.tsx',
  'apps/web/src/components/landing-pricing.tsx',
  'apps/web/src/components/legal-links.tsx',
  'apps/web/src/lib/flag.ts',
  'apps/web/src/lib/platform.ts',
  'apps/web/src/lib/returning.ts',
  'apps/web/src/lib/signed-in-redirect.ts',
  'apps/web/src/routes/_app/notes.tsx',
  'apps/web/src/routes/index.tsx',
  'packages/rpc/src/features/me/useMe.ts',
  'packages/rpc/src/features/plans/usePlans.ts',
  'tools/workers-dev.mjs',
]
const PLATFORM_PORT_EXEMPT = /\.md$|snapshot\.json$|routeTree\.gen\.ts$/

const checkPlatformNames = (dir, platform) => {
  const limits = readText(dir, LIMITS)
  assert.ok(
    readText(dir, 'apps/api/cloudflare.config.ts').includes(
      `const PLATFORM_WORKER = '${platform}-api'`,
    ),
    'PLATFORM_WORKER',
  )
  assert.ok(limits.includes(`PLATFORM_WEB_WORKER = '${platform}-web'`), 'PLATFORM_WEB_WORKER')
  assert.match(limits, new RegExp(`^export const PLATFORM_WEB_PORT = ${PLATFORM_PORTS.web}$`, 'm'))
  assert.match(limits, new RegExp(`^export const PLATFORM_API_PORT = ${PLATFORM_PORTS.api}$`, 'm'))
  assert.match(limits, new RegExp(`^export const WEB_PORT = ${PORTS.web}$`, 'm'))
  assert.match(limits, new RegExp(`^export const API_PORT = ${PORTS.api}$`, 'm'))
  for (const lang of ['ja', 'en'])
    assert.ok(
      readText(dir, `packages/i18n/src/locales/${lang}/auth.ts`).includes(
        `platformName: '${platform}'`,
      ),
      `${lang} の platformName`,
    )
  const files = filesOf(dir)
  for (const file of files) {
    const label = relative(dir, file).split(sep).join('/')
    if (label === LIMITS || PLATFORM_PORT_EXEMPT.test(label) || label.startsWith('.git/')) continue
    if (SECRET_FILES.includes(basename(file))) continue
    assert.doesNotMatch(
      readText(file),
      PLATFORM_PORT_LITERAL,
      `${label} に、プラットフォームの番号が直に書いてある（${LIMITS} の 1 か所にする）`,
    )
  }
}

const checkPlatformSecrets = (dir) => {
  for (const path of ['apps/api/.dev.vars', 'apps/api/.env.deploy']) {
    assert.equal(readText(dir, path), 'PLATFORM_SECRET=\n', path)
    assert.equal(statSync(join(dir, path)).mode & 0o777, 0o600, `${path} の権限`)
    const ignored = spawnSync('git', ['check-ignore', '-q', '--', path], { cwd: dir, env })
    assert.equal(ignored.status, 0, `${path} が git の管理に入ります`)
  }
  assert.equal(readText(dir, 'apps/api/.dev.vars.example'), 'PLATFORM_SECRET=\n')
  const [, script, file] = readJson(dir, 'apps/api/package.json').scripts['dev:env'].split(' ')
  const ensure = () =>
    spawnSync(process.execPath, [join(dir, 'apps/api', script), file], {
      cwd: join(dir, 'apps/api'),
      env,
      encoding: 'utf8',
    })
  rmSync(join(dir, file))
  const created = ensure()
  assert.equal(created.status, 0, created.stderr)
  assert.match(
    created.stdout,
    /^apps\/api\/\.dev\.vars が無かったので、空の PLATFORM_SECRET で作りました/,
  )
  assert.equal(readText(dir, file), 'PLATFORM_SECRET=\n')
  assert.equal(statSync(join(dir, file)).mode & 0o777, 0o600, `${file} の権限`)
  assert.equal(ensure().stdout, '')
}

const checkPlatformApp = (dir, platform, name) => {
  const limits = readText(dir, LIMITS)
  assert.ok(limits.includes("PLANS = ['free', 'light', 'standard']"), 'ライトのプランも通す')
  assert.ok(limits.includes(`PLATFORM_APP_ID = '${name}'`), '戻り先の印の id は、アプリの名前')
  assert.ok(
    readText(dir, 'apps/api/src/platform.ts').includes("z.enum(PLANS).catch('free')"),
    '知らないプランは、無料として読む',
  )
  assert.ok(
    readText(dir, 'apps/web/src/lib/platform.ts').includes('?from=${PLATFORM_APP_ID}'),
    'プラットフォームのページへのリンクの戻り先の印',
  )
  assert.ok(
    readText(dir, 'apps/api/src/index.ts').includes(".route('/api/plans', plansRoute)"),
    '料金を返す道',
  )
  const config = readText(dir, 'apps/api/cloudflare.config.ts')
  assert.ok(config.includes('bindings.worker({ worker: PLATFORM_WORKER })'), 'PLATFORM の binding')
  assert.ok(config.includes('PLATFORM_SECRET: bindings.secret()'), 'PLATFORM_SECRET')
  assert.match(config, /triggers: \[triggers\.scheduled\(\{ schedule: DELETED_USERS_CRON \}\)\]/)
  const worker = readText(dir, 'apps/api/src/worker.ts')
  assert.ok(worker.includes('scheduled:') && worker.includes('removeDeletedUsers'), 'worker.ts')
  assert.ok(
    readText(dir, 'apps/web/vite.config.ts').includes('VITE_PLATFORM_URL'),
    'vite.config.ts',
  )
  assert.ok(
    readText(dir, 'deploy.cf.mjs').includes(
      "import { PLATFORM_WEB_WORKER } from './apps/api/src/limits.ts'",
    ),
    'deploy.cf.mjs',
  )
  assert.match(
    readText(dir, 'apps/api/src/platform.ts'),
    /import \{[^}]*\bPLATFORM_API_PORT\b[^}]*\} from '\.\/limits'/,
    '手元のプラットフォームの番号は limits.ts から',
  )
  const readme = readText(dir, 'README.md')
  for (const heading of [
    '## ログインを設定する',
    '### 持ち主の作業',
    '### プラットフォームの側が守る約束',
    '### ログインなしの相手に見せるページに、制作者の屋号・ロゴ・色を出すとき',
    '### 知らせのメールを、プラットフォームから送らせるとき',
    '### プランごとの上限と、月の数え方',
    '### 見本と本物を、ずらさない',
    '### 確かめていないこと',
  ])
    assert.ok(readme.includes(`${heading}\n`), `README の ${heading}`)
  for (const word of [
    'GET /api/session',
    '/login?redirect=',
    '/logout?redirect=',
    '`/account`',
    '`/apps`',
    'GET /api/deleted-users',
    'PLATFORM_SECRET',
    'Run workflow',
    'CLOUDFLARE_API_TOKEN',
    platform,
  ])
    assert.ok(readme.includes(word), `README に ${word}`)
  assert.ok(
    readme.includes('`--platform` で作ったアプリは、本物では流していません'),
    'README の確かめていないこと',
  )
  assert.ok(readText(dir, RULES).includes('## ログインはプラットフォームが持つ\n'), RULES)
}

const checkPlatformDropsOnlyDocs = () => {
  const own = join(HERE, 'targets/platform')
  const replaced = new Set(filesOf(own).map((file) => projectPath(relative(own, file))))
  for (const source of PLATFORM_SOURCES) {
    const base = join(HERE, source)
    for (const file of filesOf(base)) {
      const path = projectPath(relative(base, file))
      const name = basename(path)
      if (replaced.has(path) || name.endsWith('.md') || isPackageJson(path)) continue
      if (OWN_LOGIN_PATHS.some((own) => path.startsWith(own))) continue
      if (path.startsWith('apps/mobile/') || MOBILE_ONLY.test(name) || OWN_LOGIN_ONLY.test(name))
        continue
      assert.doesNotMatch(
        readText(file)
          .split('\n')
          .filter((line) => ![PLATFORM_DROPPED_LINES[path]].flat().includes(line))
          .join('\n'),
        OWN_LOGIN_ONLY,
        `${source}/${path}: --platform のとき、この語を含む行が、黙って消える（文書と package.json 以外は、targets/platform で置き換える。消えてよい行は PLATFORM_DROPPED_LINES に書く）`,
      )
    }
  }
}

const checkPlatformScoreItems = async (dir) => {
  const [template, own] = await Promise.all(
    [join(HERE, 'template'), dir].map((base) => import(pathToFileURL(join(base, LIMITS)).href)),
  )
  assert.deepEqual(own.SCORE_ITEMS, template.SCORE_ITEMS)
  assert.equal(own.SCORE_TARGET, template.SCORE_TARGET)
  assert.equal(String(own.scoreOf), String(template.scoreOf))
}

const checkPlatformProject = (dir, { name, platform }) => {
  const files = filesOf(dir).filter((file) => !SECRET_FILES.includes(basename(file)))
  checkSyntax(dir, files)
  const text = textOf(files)
  assert.doesNotMatch(text, /my-app|my-platform/)
  assert.doesNotMatch(text.replaceAll('acme.workers.dev', ''), /[a-z0-9-]\.workers\.dev/)
  assert.doesNotMatch(text, OWN_LOGIN_WORDS)
  assert.doesNotMatch(text, /\bexpo\b|expo_|mobile|スマホ/i)
  assert.doesNotMatch(text, /メモの上/)
  for (const path of [...OWN_LOGIN_PATHS, PLATFORM_MOVED_HOME])
    assert.ok(!existsSync(join(dir, path)), path)
  assert.equal(readJson(dir, 'apps/api/package.json').exports['./auth'], undefined)
  for (const path of PLATFORM_FILES) assert.ok(existsSync(join(dir, path)), path)
  assert.ok(!existsSync(join(dir, 'apps/mobile')))
  for (const file of files.filter(isPackageJson)) {
    const names = Object.keys({
      ...readJson(file).dependencies,
      ...readJson(file).devDependencies,
    })
    assert.deepEqual(
      names.filter((dependency) => /better-auth|^expo/.test(dependency)),
      [],
      relative(dir, file),
    )
  }
  assert.equal(readJson(dir, 'package.json').name, name)
  assert.ok(!existsSync(join(dir, '.mcp.json')) && !existsSync(join(dir, '.claude')))
  for (const file of COMMON_FILES) assert.ok(existsSync(join(dir, file)), file)

  checkDeployFiles(dir, 'cloudflare')
  checkDeployScripts(dir, 'cloudflare', 'sqlite')
  checkCloudflarePackages(dir, files, 'cloudflare')
  checkCloudflareConfigs(dir, name, 'sqlite')
  assert.match(readText(dir, 'apps/web/vite.config.ts'), /VITE_API_URL/)
  checkReadme(dir, 'cloudflare', name, 'sqlite')
  checkDbWords(files, 'sqlite')
  checkTargets(dir, name, {
    deploy: 'cloudflare',
    db: 'sqlite',
    dockerDb: false,
    expo: false,
    platform,
  })
  checkPlatformNames(dir, platform)
  checkPlatformSecrets(dir)
  checkPlatformApp(dir, platform, name)
  checkComposeEnv(dir)
  checkScriptReferences(dir)
  checkHookReferences(dir, files)
  checkShell(dir)
  checkLocalChecks(dir, 'cloudflare', 'sqlite', platform)
  checkNoTests(dir, files)
  checkNoE2e(dir, files)
  checkGenerateStops(dir)
  checkPlan(dir, { deploy: 'cloudflare', db: 'sqlite', expo: false, login: 'platform' })
  checkGeneratorPackage(dir)
  checkGates(dir)
  checkPortsInOnePlace(dir, files)
  checkDevPorts(dir, { deploy: 'cloudflare', expo: false, name, platform })
  checkSampleList(dir, false)
  checkAgents(dir)
  checkPlaybook(dir, 'cloudflare')
  checkScore(dir)
  checkScreenRules(dir, ['notes.tsx'])
  checkSharedParts(dir)
  checkDi(dir)
  checkRequestLanguage(dir)
  checkServerWithoutText(dir)
  checkHonoCli(dir, { deploy: 'cloudflare', db: 'sqlite', platform })
}

const withoutReact = (pkg) => {
  const { react: _react, 'react-dom': _reactDom, ...dependencies } = pkg.dependencies
  return { ...pkg, dependencies }
}

const checkOnlyExpoRemoved = (expoDir, plainDir) => {
  for (const file of filesOf(plainDir).filter((path) => !SECRET_FILES.includes(basename(path)))) {
    const label = relative(plainDir, file)
    const original = readText(expoDir, label)
    if (label === join('apps', 'web', 'package.json'))
      assert.deepEqual(withoutReact(JSON.parse(readText(file))), withoutReact(JSON.parse(original)))
    else if (!/expo|mobile/i.test(original)) assert.equal(readText(file), original, label)
  }
}

const checkVersionsAgree = () => {
  const found = new Map()
  for (const source of SOURCES)
    for (const file of filesOf(source).filter(isPackageJson)) {
      const label = relative(HERE, file).split(sep).join('/')
      const pkg = readJson(file)
      for (const field of ['dependencies', 'devDependencies'])
        for (const [name, version] of Object.entries(pkg[field] ?? {})) {
          if (version.startsWith('workspace:')) continue
          if (name === 'react' && label === 'template/apps/mobile/package.json') continue
          found.set(name, [...(found.get(name) ?? []), { version, label }])
        }
    }
  for (const [name, uses] of found)
    assert.equal(
      new Set(uses.map(({ version }) => version)).size,
      1,
      `${name} の版が、場所によって違う: ${uses.map(({ version, label }) => `${label} ${version}`).join(' / ')}`,
    )
  const authVersions = [...found]
    .filter(([name]) => name === 'better-auth' || name.startsWith('@better-auth/'))
    .flatMap(([, uses]) => uses.map(({ version }) => version))
  assert.equal(new Set(authVersions).size, 1, 'better-auth と @better-auth/* は、同じ版')
  assert.match(
    readJson(HERE, 'template/package.json').packageManager,
    /^pnpm@\d+\.\d+\.\d+$/,
    'template/package.json の packageManager は、作られるアプリの pnpm の版の、1 か所',
  )
}

const checkNoPlaceholderInTables = () => {
  for (const source of SOURCES)
    for (const file of filesOf(source).filter((path) => path.endsWith('.md')))
      for (const line of readText(file).split('\n'))
        assert.ok(
          !/^\s*\|.*(my-app|my-platform)/.test(line),
          `${relative(source, file)}: 表の中の my-app と my-platform は、名前の長さで Prettier の整形がずれる: ${line}`,
        )
}

const nodeNumbers = (files, pattern) =>
  files.flatMap((file) => [...readText(file).matchAll(pattern)].map(([, number]) => number))

const checkNodeVersions = () => {
  const template = join(published, 'template')
  const files = filesOf(join(published, 'targets'))
  const named = (name) => files.filter((file) => basename(file) === name)
  const workflows = files.filter(
    (file) =>
      /\.ya?ml$/.test(file) && dirname(file).split(sep).slice(-2).join('/') === '.github/workflows',
  )
  const engine = (...path) => [readJson(...path).engines.node.match(/^>=(\d+)$/)?.[1]]
  const found = {
    'package.json の engines': engine(HERE, 'package.json'),
    'このリポジトリの .node-version': [
      readText(HERE, '.node-version').match(/^(\d+)\.\d+\.\d+\n$/)?.[1],
    ],
    'このリポジトリの workflow の node-version': nodeNumbers(
      filesOf(join(HERE, '.github/workflows')),
      /^\s+node-version: (\d+)$/gm,
    ),
    'template/package.json の engines': engine(template, 'package.json'),
    'template/.node-version': [
      readText(template, '.node-version').match(/^(\d+)\.\d+\.\d+\n$/)?.[1],
    ],
    'workflow の node-version': nodeNumbers(workflows, /^\s+node-version: (\d+)$/gm),
    'Dockerfile の node:N-slim': nodeNumbers(named('Dockerfile'), /^FROM node:(\d+)-slim/gm),
    'infra の nodejsN.x': nodeNumbers(
      files.filter((file) => file.endsWith('.tf')),
      /nodejs(\d+)\.x/g,
    ),
    'build.mjs の nodeN': nodeNumbers(named('build.mjs'), /target: 'node(\d+)'/g),
  }
  for (const [where, numbers] of Object.entries(found))
    assert.deepEqual(
      [...new Set(numbers)],
      [NODE_MAJOR],
      `${where} が、index.mjs の NODE_MAJOR（${NODE_MAJOR}）と同じ番号ではない`,
    )
}

const checkReadmeTags = () => {
  const targets = readdirSync(join(HERE, 'targets'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
  const tagged = ['README.md', 'README.en.md', 'docs/playbook.md', 'docs/playbook.en.md'].flatMap(
    (file) => [
      join(HERE, 'template', file),
      ...targets.map((name) => join(HERE, 'targets', name, file)),
    ],
  )
  for (const file of tagged.filter((path) => existsSync(path)))
    for (const line of readText(file).split('\n')) {
      const tag = line.match(TAGGED_LINE)?.[2]
      if (tag !== undefined)
        assert.ok(
          targets.includes(tag),
          `${relative(HERE, file)}: 行の印 [${tag}] が、targets/ のフォルダの名前に無い（その行は、どの組み合わせでも消える）`,
        )
    }
}

const checkTargetFolders = () => {
  const targets = join(published, 'targets')
  const names = readdirSync(targets, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
  assert.deepEqual(names, [...new Set(TARGET_COMBOS.flatMap(chosenTargets))].sort())
  for (const name of names.filter(
    (target) => !['cloudflare', 'platform'].some((own) => target.startsWith(own)),
  ))
    for (const file of filesOf(join(targets, name)))
      checkWithoutCloudflare(`targets/${relative(targets, file)}`, file)
}

const checkPackedFiles = () => {
  const [{ files }] = JSON.parse(
    execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {
      cwd: HERE,
      encoding: 'utf8',
    }),
  )
  const paths = files.map((file) => file.path)
  assert.deepEqual(
    readJson(HERE, 'package.json').bin,
    { 'create-hono-tanstack-start': 'index.mjs' },
    'bin に ./ を付けない（付けると、npm publish が「script name … was invalid and removed」と警告する）',
  )
  for (const path of [
    'index.mjs',
    'language.mjs',
    'generate/index.mjs',
    'generate/crud/index.mjs',
    'generate/crud/table.mjs',
    'translations.json',
    'README.md',
    'README.ja.md',
    'LICENSE',
    'template/README.en.md',
    'template/CLAUDE.en.md',
    'template/_gitignore',
    'template/.node-version',
    'template/.prettierignore',
    'template/.husky/pre-commit',
    'template/.husky/pre-push',
    'template/apps/mobile/lib/auth-client.ts',
    'template/tools/ensure-env.mjs',
    'template/tools/deploy-ready.mjs',
    'template/tools/score.mjs',
    'template/tools/e2e-mobile.mjs',
    'template/e2e/web/playwright.config.ts',
    'template/apps/mobile/.maestro/notes.yaml',
    'template/.vscode/tasks.json',
    'targets/cloudflare/deploy.cf.mjs',
    'targets/cloudflare/.github/workflows/ci.yml',
    'targets/cloudflare-sqlite/.github/workflows/deploy.yml',
    'targets/cloudflare-postgres/.github/workflows/deploy.yml',
    'targets/server/.github/workflows/ci.yml',
    'targets/aws/.github/workflows/ci.yml',
    'targets/aws/.github/workflows/deploy.yml',
    'targets/aws/infra/bootstrap.yaml',
    'targets/platform/README.md',
    'targets/platform/deploy.cf.mjs',
    'targets/platform/.github/workflows/deploy.yml',
    'targets/platform/apps/api/src/platform.ts',
    'targets/platform/apps/api/migrations/20261201121824_init/migration.sql',
    'targets/cloudflare/apps/web/cloudflare.config.ts',
    'targets/cloudflare-postgres/apps/api/cloudflare.config.ts',
    'targets/cloudflare-sqlite/apps/api/cloudflare.config.ts',
    'targets/db-postgres-pglite/apps/api/drizzle.config.ts',
    'targets/db-postgres-docker/compose.dev.yaml',
    'targets/aws/apps/api/drizzle.config.ts',
    'targets/server/README.md',
    'targets/server-postgres/apps/api/src/dev.ts',
    'targets/aws/README.md',
    'targets/node/README.md',
    'targets/node-sqlite/apps/api/src/dev.ts',
  ])
    assert.ok(paths.includes(path), path)
  for (const folder of ['targets', 'generate'])
    for (const file of filesOf(join(HERE, folder)).filter((f) => basename(f) !== '.DS_Store'))
      assert.ok(paths.includes(relative(HERE, file).split(sep).join('/')), relative(HERE, file))
  assert.deepEqual(
    paths.filter((path) => /\.claude|\.mcp\.json|node_modules|\.DS_Store|\.git\//.test(path)),
    [],
  )
}

const sortedObject = (object) =>
  Object.fromEntries(
    Object.keys(object)
      .sort()
      .map((key) => [key, object[key]]),
  )

const fixturePackage = (target) => ({
  ...(target === 'server' && { name: 'server', version: '9' }),
  scripts: { [target]: target, last: target },
  dependencies: { [`dep-${target}`]: '1', shared: target },
  devDependencies: { [`dev-${target}`]: '1' },
})

const fixtureSettings = ({ cloudflare, mobile }) => ({
  'editor.formatOnSave': true,
  ...(cloudflare && { 'cloudflare.path': 'x' }),
  ...(mobile && { 'mobile.path': 'y' }),
  'files.exclude': { ...(cloudflare && { '**/.wrangler': true }), '**/.turbo': true },
  'search.exclude': { '**/node_modules': true, ...(cloudflare && { '**/.cloudflare': true }) },
  tasks: [
    ...(cloudflare ? [{ label: 'cloudflare dev', type: 'shell' }] : []),
    { label: 'api', type: 'shell' },
    ...(mobile ? [{ label: 'expo start', type: 'shell' }] : []),
  ],
})

const fixtureHook = ({ cloudflare, mobile }) =>
  [
    'echo start',
    ...(cloudflare ? ['echo wrangler deploy'] : []),
    ...(mobile ? ['echo expo start'] : []),
    'echo end',
    '',
  ].join('\n')

const fixtureSample = ({ cloudflare, mobile, ownLogin }) => ({
  name: 'sample',
  scripts: {
    dev: 'base',
    ...(cloudflare && { 'deploy:cf': 'node deploy.cf.mjs' }),
    ...(mobile && { 'dev:mobile': 'expo start' }),
  },
  dependencies: {
    ...(cloudflare && { '@cloudflare/vite-plugin': '1' }),
    ...(mobile && { expo: '1' }),
    ...(ownLogin && { 'better-auth': '1' }),
    zod: '1',
  },
})

const prettyJson = (value) => `${JSON.stringify(value, null, 2)}\n`

const FIXTURE_BUILDS = [
  { name: 'out-cloudflare', deploy: 'cloudflare', db: 'postgres', dockerDb: false, expo: false },
  { name: 'out-docker', deploy: 'node', db: 'postgres', dockerDb: true, expo: false },
  { name: 'out-sqlite', deploy: 'node', db: 'sqlite', dockerDb: false, expo: false },
  { name: 'out-aws-expo', deploy: 'aws', db: 'postgres', dockerDb: false, expo: true },
  { name: 'out-cloudflare-expo', deploy: 'cloudflare', db: 'sqlite', dockerDb: false, expo: true },
  { ...PLATFORM_COMBO, name: 'out-platform', expo: false, platform: 'plat-x' },
]
const FIXTURE_PLATFORM_PORTS = { web: 5123, api: 6234 }

const checkOverlayRules = () => {
  const fixture = join(root, 'fixture')
  const targetNames = [...new Set(TARGET_COMBOS.flatMap(chosenTargets))]
  const put = (path, content) => {
    mkdirSync(dirname(join(fixture, path)), { recursive: true })
    writeFileSync(
      join(fixture, path),
      typeof content === 'string' ? content : JSON.stringify(content),
    )
  }
  const build = (name, { deploy, db, dockerDb, expo, platform }) =>
    spawnSync(
      process.execPath,
      [
        join(fixture, 'index.mjs'),
        name,
        ...publishArgs({ deploy, db, dockerDb }),
        expo ? '--expo' : '--no-expo',
        ...(platform ? ['--platform', platform] : []),
        '--yes',
        '--no-install',
      ],
      { cwd: fixture, env, encoding: 'utf8' },
    )
  const everything = { cloudflare: true, mobile: true, ownLogin: true }
  put('index.mjs', readText(published, 'index.mjs'))
  put('language.mjs', readText(published, 'language.mjs'))
  put('package.json', FIXTURE_GENERATOR)
  symlinkSync(join(HERE, 'node_modules'), join(fixture, 'node_modules'))
  put('template/_gitignore', 'node_modules/\n')
  put('template/.prettierignore', 'dist/\n')
  put('template/README.md', '# my-app\n\n\n')
  put('template/eslint.config.mjs', 'base\n')
  put('template/apps/api/package.json', {})
  put(
    'template/apps/api/src/limits.ts',
    `export const WEB_PORT = 4123\nexport const API_PORT = 9234\nexport const PLATFORM_WEB_PORT = ${FIXTURE_PLATFORM_PORTS.web}\nexport const PLATFORM_API_PORT = ${FIXTURE_PLATFORM_PORTS.api}\n`,
  )
  put('template/apps/api/src/auth.ts', 'own login\n')
  put('template/apps/web/src/components/password-input.tsx', 'own login\n')
  put('template/own-login.txt', 'keep\n\nline of better-auth\n\nlast\n')
  put('template/NOTES.md', '## keep\n\nbase keep\n\n## swap\n\nbase swap\n')
  put('template/swap.txt', 'base\n')
  put('template/apps/web/package.json', { name: '@app/web', dependencies: {} })
  put('template/' + PLATFORM_MOVED_HOME, "createFileRoute('/_app/')\n")
  put('template/apps/mobile/package.json', {
    name: '@app/mobile',
    dependencies: { react: '19.9.9' },
  })
  put('template/settings.json', prettyJson(fixtureSettings(everything)))
  put('template/hook.sh', fixtureHook(everything))
  put('template/mobile-only.txt', 'x\n')
  put('template/cloudflare-only.txt', 'x\n')
  put('template/packages/sample/package.json', prettyJson(fixtureSample(everything)))
  put('template/package.json', {
    name: 'my-app',
    private: true,
    scripts: { dev: 'base', start: 'base' },
    dependencies: { zod: '1', hono: '1' },
    devDependencies: { tsx: '1' },
  })
  for (const target of targetNames) {
    put(`targets/${target}/package.json`, fixturePackage(target))
    put(`targets/${target}/README.md`, `#### ${target} of my-app\n`)
    put(`targets/${target}/_gitignore`, `${target}/\n`)
    put(`targets/${target}/.prettierignore`, `${target}/\n`)
    put(`targets/${target}/.dockerignore`, `${target}\n`)
    put(`targets/${target}/.env.example`, `${target}=1\n`)
    put(`targets/${target}/${target}.txt`, 'x\n')
  }
  put('targets/platform/NOTES.md', '## swap\n\nplatform swap\n\n## added\n\nplatform added\n')
  put('targets/platform/swap.txt', 'platform\n')
  put('targets/platform/where.txt', 'my-platform\n')

  for (const flags of FIXTURE_BUILDS) {
    const { name, deploy, expo, platform } = flags
    const built = build(name, flags)
    assert.equal(built.status, 0, built.stderr)
    assert.ok(
      built.stdout.includes(
        deploy === 'cloudflare'
          ? 'http://localhost:9234/api/health'
          : 'http://localhost:4123/api/health',
      ),
      `${name} の案内の番号は、limits.ts から読む`,
    )
    if (deploy !== 'cloudflare')
      assert.ok(
        readText(fixture, name, '.env').includes('BETTER_AUTH_URL=http://localhost:4123\n'),
        `${name} の .env の番号は、limits.ts から読む`,
      )
    const chosen = chosenTargets(flags)
    const merged = (field, base) =>
      Object.assign({}, base, ...chosen.map((target) => fixturePackage(target)[field]))
    assert.equal(
      readText(fixture, name, 'package.json'),
      prettyJson({
        name,
        private: true,
        scripts: {
          ...merged('scripts', { dev: 'base', start: 'base' }),
          g: `${FIXTURE_GENERATOR.name} g --lang ja`,
        },
        dependencies: sortedObject(merged('dependencies', { zod: '1', hono: '1' })),
        devDependencies: sortedObject({
          ...merged('devDependencies', { tsx: '1' }),
          [FIXTURE_GENERATOR.name]: FIXTURE_GENERATOR.version,
        }),
        ...(chosen.includes('server') && { version: '9' }),
      }),
      `${name} の package.json`,
    )
    assert.equal(
      readText(fixture, name, 'README.md'),
      `# ${name}\n\n${chosen.map((target) => `#### ${target} of ${name}`).join('\n\n')}\n`,
      `${name} の README の順`,
    )
    for (const [file, base] of [
      ['.gitignore', 'node_modules/\n\n'],
      ['.prettierignore', 'dist/\n\n'],
    ])
      assert.equal(
        readText(fixture, name, file),
        `${base}${chosen.map((target) => `${target}/`).join('\n\n')}\n`,
        `${name} の ${file}`,
      )
    for (const [file, line] of [
      ['.dockerignore', (target) => target],
      ['.env.example', (target) => `${target}=1`],
    ])
      assert.equal(
        readText(fixture, name, file),
        `${chosen.map(line).join('\n\n')}\n`,
        `${name} の ${file}`,
      )
    for (const target of targetNames)
      assert.equal(
        existsSync(join(fixture, name, `${target}.txt`)),
        chosen.includes(target),
        target,
      )
    assert.equal(existsSync(join(fixture, name, 'apps/mobile')), expo, `${name} の apps/mobile`)
    for (const [file, kept] of [
      ['mobile-only.txt', expo],
      ['cloudflare-only.txt', deploy === 'cloudflare'],
    ])
      assert.equal(existsSync(join(fixture, name, file)), kept, `${name} の ${file}`)

    const kept = { cloudflare: deploy === 'cloudflare', mobile: expo, ownLogin: !platform }
    assert.equal(
      readText(fixture, name, 'settings.json'),
      prettyJson(fixtureSettings(kept)),
      `${name} の settings.json`,
    )
    assert.equal(readText(fixture, name, 'hook.sh'), fixtureHook(kept), `${name} の hook.sh`)
    assert.equal(
      readText(fixture, name, 'packages/sample/package.json'),
      prettyJson(fixtureSample(kept)),
      `${name} の packages/sample/package.json`,
    )
    const own = ['apps/api/src/auth.ts', 'apps/web/src/components/password-input.tsx']
    for (const file of own)
      assert.equal(existsSync(join(fixture, name, file)), !platform, `${name} の ${file}`)
    assert.equal(
      readText(fixture, name, 'own-login.txt'),
      platform ? 'keep\n\nlast\n' : 'keep\n\nline of better-auth\n\nlast\n',
      `${name} の own-login.txt`,
    )
    assert.equal(
      readText(fixture, name, 'swap.txt'),
      platform ? 'platform\n' : 'base\n',
      `${name} の swap.txt`,
    )
    assert.equal(
      readText(fixture, name, 'NOTES.md'),
      platform
        ? '## keep\n\nbase keep\n\n## swap\n\nplatform swap\n\n## added\n\nplatform added\n'
        : '## keep\n\nbase keep\n\n## swap\n\nbase swap\n',
      `${name} の NOTES.md`,
    )
    assert.equal(
      existsSync(join(fixture, name, 'where.txt')),
      Boolean(platform),
      `${name} の where.txt`,
    )
    if (platform) {
      assert.equal(readText(fixture, name, 'where.txt'), `${platform}\n`)
      assert.equal(
        readText(fixture, name, 'apps/web/src/routes/_app/notes.tsx'),
        "createFileRoute('/_app/notes')\n",
      )
      for (const [text, port] of [
        ['画面', FIXTURE_PLATFORM_PORTS.web],
        ['サーバ', FIXTURE_PLATFORM_PORTS.api],
      ])
        assert.ok(
          built.stdout.includes(`http://localhost:${port}`),
          `${name} の案内の ${text} の番号`,
        )
      for (const file of ['.dev.vars', '.env.deploy'])
        assert.equal(readText(fixture, name, 'apps/api', file), 'PLATFORM_SECRET=\n')
    }
  }

  put('targets/node-postgres/eslint.config.mjs', 'node\n')
  const conflict = build('conflict', { deploy: 'node', db: 'postgres', dockerDb: false })
  assert.notEqual(conflict.status, 0)
  assert.ok(conflict.stderr.includes('テンプレートの誤り'))
  assert.ok(conflict.stderr.includes(join('targets', 'node-postgres', 'eslint.config.mjs')))
}

const CODE_TRANSLATIONS = sortedTable(readJson(HERE, 'translations.json'))
const softFailures = []

const soft = (name, problems) => {
  if (problems.length > 0) softFailures.push({ name, problems })
}

const isDoc = (path) => path.endsWith('.md')
const isJapaneseLocale = (path) => path.split(sep).join('/').includes(JAPANESE_LOCALES)
const japaneseLine = (text) => text.split('\n').find((line) => JAPANESE.test(line))
const placeholdersOf = (text) => [...text.matchAll(/\{(\w+)\}/g)].map(([, name]) => name).sort()

const checkMessages = () => {
  assert.deepEqual(LANGUAGES, ['ja', 'en'])
  assert.deepEqual(
    Object.keys(MESSAGES.en).sort(),
    Object.keys(MESSAGES.ja).sort(),
    'コマンドの文: 日本語と英語で、キーが同じ',
  )
  for (const key of Object.keys(MESSAGES.ja)) {
    assert.doesNotMatch(MESSAGES.en[key], JAPANESE, `コマンドの文 ${key}: 英語に日本語の字がある`)
    assert.deepEqual(
      placeholdersOf(MESSAGES.en[key]),
      placeholdersOf(MESSAGES.ja[key]),
      `コマンドの文 ${key}: { } の名前が、日本語と英語で違う`,
    )
  }
  for (const language of LANGUAGES)
    assert.ok(
      MESSAGES[language].usage.split('\n')[0].endsWith(' [--no-install] [--yes]'),
      `${language} の使い方の 1 行目`,
    )
}

const checkCodeTranslations = () => {
  const used = new Set()
  for (const file of SOURCES.flatMap((source) => filesOf(source))) {
    const label = relative(HERE, file)
    if (isDoc(label) || isJapaneseLocale(label) || basename(file) === '.DS_Store') continue
    const text = readText(file)
    for (const [ja] of CODE_TRANSLATIONS) if (text.includes(ja)) used.add(ja)
    const left = japaneseLine(translated(text, CODE_TRANSLATIONS))
    assert.equal(
      left,
      undefined,
      `${label}: 対応表（translations.json）に無い日本語: ${left?.trim()}`,
    )
  }
  for (const [ja, en] of CODE_TRANSLATIONS) {
    assert.ok(used.has(ja), `translations.json に、どのファイルにも無いキー: ${ja.slice(0, 60)}`)
    assert.doesNotMatch(en, JAPANESE, `translations.json の英語に日本語の字: ${en.slice(0, 60)}`)
  }
}

const outlineOf = (text) => {
  const lines = text.split('\n')
  const headings = []
  let fenced = false
  let fences = 0
  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      fences += 1
      fenced = !fenced
    } else if (!fenced) {
      const heading = line.match(/^(#{1,6}) (.+)$/)
      if (heading) headings.push({ level: heading[1].length, text: heading[2] })
    }
  }
  return {
    headings,
    fences,
    tags: lines.map((line) => line.match(TAGGED_LINE)?.[2]).filter((tag) => tag !== undefined),
    dropped: [MOBILE_ONLY, CLOUDFLARE_ONLY, OWN_LOGIN_ONLY].map(
      (pattern) => lines.filter((line) => pattern.test(line)).length,
    ),
  }
}

const sameOutline = (ja, en, where) => {
  const problems = []
  const levels = (outline) => outline.headings.map(({ level }) => level).join('')
  if (levels(ja) !== levels(en))
    problems.push(
      `${where}: 見出しの数と段の深さが違う（日本語 ${ja.headings.length} 個 ${levels(ja)}・英語 ${en.headings.length} 個 ${levels(en)}）`,
    )
  if (ja.fences !== en.fences)
    problems.push(`${where}: コードの囲みの数が違う（日本語 ${ja.fences}・英語 ${en.fences}）`)
  if (ja.tags.join(',') !== en.tags.join(','))
    problems.push(
      `${where}: 行の印の並びが違う（日本語 ${ja.tags.join(',')}・英語 ${en.tags.join(',')}）`,
    )
  const [mobile, cloudflare, ownLogin] = ja.dropped.map((count, i) => [count, en.dropped[i]])
  for (const [name, [a, b]] of [
    ['expo か mobile', mobile],
    ['cloudflare 系の語', cloudflare],
    ['better-auth 系の語', ownLogin],
  ])
    if (a !== b)
      problems.push(
        `${where}: 行を落とす仕組みが見る語（${name}）を含む行の数が違う（日本語 ${a}・英語 ${b}）。違うと、英語と日本語で、残る行が変わる`,
      )
  return problems
}

const markdownSources = () =>
  SOURCES.flatMap((source) =>
    filesOf(source).filter((file) => isDoc(file) && !ENGLISH_DOC.test(file)),
  )

const docPairs = () => markdownSources().map((ja) => ({ ja, en: ja.replace(/\.md$/, '.en.md') }))

const docPairProblems = () => {
  const problems = []
  for (const { ja, en } of docPairs()) {
    const where = relative(HERE, en)
    if (!existsSync(en)) {
      problems.push(`${where}: ありません（${relative(HERE, ja)} の英語）`)
      continue
    }
    const english = readText(en)
    const left = japaneseLine(english)
    if (left) problems.push(`${where}: 日本語の字が残っている: ${left.trim().slice(0, 60)}`)
    problems.push(...sameOutline(outlineOf(readText(ja)), outlineOf(english), where))
  }
  for (const file of SOURCES.flatMap((source) => filesOf(source)).filter((f) =>
    ENGLISH_DOC.test(f),
  ))
    if (!existsSync(file.replace(ENGLISH_DOC, '.md')))
      problems.push(`${relative(HERE, file)}: 日本語の元の .md がありません`)
  return problems
}

const headingProblems = () => {
  const found = new Map()
  for (const { ja, en } of docPairs()) {
    if (!existsSync(en)) continue
    const [a, b] = [ja, en].map((file) => outlineOf(readText(file)).headings)
    if (a.length !== b.length || a.some(({ level }, i) => level !== b[i].level)) continue
    a.forEach(({ text }, i) => {
      const english = found.get(text) ?? new Map()
      english.set(b[i].text, [...(english.get(b[i].text) ?? []), relative(HERE, en)])
      found.set(text, english)
    })
  }
  return [...found]
    .filter(([, english]) => english.size > 1)
    .map(
      ([text, english]) =>
        `「${text}」の英語が、ファイルによって違う: ${[...english]
          .map(([name, files]) => `"${name}"（${files.join('・')}）`)
          .join(' / ')}`,
    )
}

const createWith = (lang, cwd, ...args) => create(cwd, '--lang', lang, ...args)

const checkLanguageChoice = () => {
  writeFileSync(join(root, 'a-file'), 'x')
  const blank = { LC_ALL: '', LC_MESSAGES: '', LANG: '' }
  const helpIn = (extraEnv, ...args) =>
    runWith({ ...blank, ...extraEnv }, root, ...args, '--help').stdout
  const languageOf = (stdout) =>
    stdout.startsWith('使い方: ') ? 'ja' : stdout.startsWith('Usage: ') ? 'en' : stdout.slice(0, 20)
  const fallback = execFileSync(
    process.execPath,
    ['-e', 'process.stdout.write(Intl.DateTimeFormat().resolvedOptions().locale)'],
    { env: { ...env, ...blank }, encoding: 'utf8' },
  )
  for (const [settings, expected] of [
    [{ LC_ALL: 'ja_JP.UTF-8' }, 'ja'],
    [{ LC_ALL: 'en_US.UTF-8' }, 'en'],
    [{ LC_ALL: 'C' }, 'en'],
    [{ LANG: 'ja_JP.UTF-8' }, 'ja'],
    [{ LANG: 'ja' }, 'ja'],
    [{ LANG: 'en_US.UTF-8' }, 'en'],
    [{ LANG: 'C' }, 'en'],
    [{ LANG: 'C.UTF-8' }, 'en'],
    [{ LC_MESSAGES: 'ja_JP.UTF-8' }, 'ja'],
    [{ LC_ALL: 'en_US.UTF-8', LANG: 'ja_JP.UTF-8' }, 'en'],
    [{ LC_ALL: 'ja_JP.UTF-8', LANG: 'en_US.UTF-8' }, 'ja'],
    [{ LC_MESSAGES: 'en_US.UTF-8', LANG: 'ja_JP.UTF-8' }, 'en'],
    [{ LC_MESSAGES: 'ja_JP.UTF-8', LANG: 'en_US.UTF-8' }, 'ja'],
    [{}, /^ja/i.test(fallback) ? 'ja' : 'en'],
  ])
    assert.equal(languageOf(helpIn(settings)), expected, JSON.stringify(settings))
  for (const [args, settings, expected] of [
    [['--lang', 'en'], { LC_ALL: 'ja_JP.UTF-8' }, 'en'],
    [['--lang=en'], { LC_ALL: 'ja_JP.UTF-8' }, 'en'],
    [['--lang', 'ja'], { LC_ALL: 'en_US.UTF-8' }, 'ja'],
    [['--lang=ja'], { LANG: 'en_US.UTF-8' }, 'ja'],
  ])
    assert.equal(
      languageOf(helpIn(settings, ...args)),
      expected,
      `${args.join(' ')} ${JSON.stringify(settings)}`,
    )
  assert.equal(helpIn({ LC_ALL: 'en_US.UTF-8' }, '--lang', 'ja'), MESSAGES.ja.usage + '\n')
  assert.equal(helpIn({ LC_ALL: 'ja_JP.UTF-8' }, '--lang', 'en'), MESSAGES.en.usage + '\n')
  assert.equal(helpIn({ LC_ALL: 'ja_JP.UTF-8' }, '-h'), MESSAGES.ja.usage + '\n')

  const generatorIn = (extraEnv, ...args) => runWith({ ...blank, ...extraEnv }, root, 'g', ...args)
  for (const [args, settings, expected] of [
    [[], { LC_ALL: 'ja_JP.UTF-8' }, 'ja'],
    [[], { LC_ALL: 'en_US.UTF-8' }, 'en'],
    [['--lang', 'en'], { LC_ALL: 'ja_JP.UTF-8' }, 'en'],
    [['--lang=ja'], { LC_ALL: 'en_US.UTF-8' }, 'ja'],
    [['--lang', 'ja', '--lang', 'en'], { LC_ALL: 'ja_JP.UTF-8' }, 'en'],
    [['--lang', 'en', '--lang=ja'], { LC_ALL: 'en_US.UTF-8' }, 'ja'],
  ]) {
    const shown = generatorIn(settings, ...args)
    assert.equal(shown.stdout, MESSAGES[expected].genUsage + '\n', `g ${args.join(' ')}`)
    assert.equal(shown.status, 0, `g ${args.join(' ')}`)
    const named = generatorIn(settings, ...args, 'crud', 'post', 'title:string')
    assert.match(
      named.stderr,
      expected === 'ja' ? /^アプリの一番上のフォルダ/ : /^Run this in the top folder/,
      `g ${args.join(' ')} crud …: 作るものの名前の前でも後ろでも、--lang が効く`,
    )
  }

  for (const [settings, language, message] of [
    [{ LC_ALL: 'ja_JP.UTF-8' }, 'ja', '--lang には ja か en を指定してください（fr）'],
    [{ LC_ALL: 'en_US.UTF-8' }, 'en', '--lang must be ja or en (got fr)'],
  ]) {
    const refused = runWith(settings, root, 'bad-lang-app', '--lang', 'fr', '--yes')
    assert.equal(refused.status, 1, language)
    assert.ok(refused.stderr.startsWith(`${message}\n\n`), refused.stderr.slice(0, 80))
    assert.ok(refused.stderr.includes(MESSAGES[language].usage), `${language} の使い方も出る`)
    assert.ok(!existsSync(join(root, 'bad-lang-app')))
  }
  for (const [settings, message] of [
    [{ LC_ALL: 'ja_JP.UTF-8' }, '--lang には、値が要ります'],
    [{ LC_ALL: 'en_US.UTF-8' }, '--lang needs a value'],
  ])
    assert.ok(
      runWith(settings, root, 'bad-lang-app', '--yes', '--lang').stderr.startsWith(`${message}\n`),
      message,
    )

  const english = (...args) => run(root, '--lang', 'en', ...args)
  for (const [args, message] of [
    [['--nope', 'x-app', '--yes'], 'Unknown option: --nope'],
    [['--aws', 'x-app', '--yes'], '--aws is now --deploy aws'],
    [['--node', 'x-app', '--yes'], '--node is now --deploy node'],
    [['x-app', '--yes', '--db'], '--db needs a value'],
    [['x-app', '--deploy', '--yes'], '--deploy needs a value'],
    [['x-app', '--yes=1'], '--yes does not take a value'],
    [['x-app', '--yes', '--db', 'mysql'], '--db must be postgres or sqlite (got mysql)'],
    [
      ['x-app', '--yes', '--deploy', 'gcp'],
      '--deploy must be one of cloudflare, aws, node (got gcp)',
    ],
    [
      ['x-app', '--yes', '--db', 'sqlite', '--deploy', 'aws'],
      '--deploy aws runs on PostgreSQL (RDS), so it cannot be used with --db sqlite',
    ],
    [
      ['x-app', '--yes', '--db', 'sqlite', '--docker-db'],
      '--docker-db runs the local PostgreSQL in Docker, so it cannot be used with --db sqlite',
    ],
    [
      ['x-app', '--yes', '--deploy', 'aws', '--docker-db'],
      '--docker-db runs the local PostgreSQL in Docker. With --deploy aws, the local database is the RDS (PostgreSQL) on Floci',
    ],
    [
      ['x-app', '--yes', '--platform', 'Acme'],
      '--platform must be the prefix of the platform Worker names',
    ],
    [
      ['x-app', '--yes', '--platform', 'acme', '--deploy', 'aws'],
      '--platform works only with Cloudflare, SQLite and no mobile app',
    ],
    [['one', 'two', '--yes'], 'Give only one folder (one two)'],
  ]) {
    const refused = english(...args)
    assert.equal(refused.status, 1, args.join(' '))
    assert.ok(
      refused.stderr.startsWith(message),
      `${args.join(' ')}: ${refused.stderr.slice(0, 100)}`,
    )
    assert.ok(refused.stderr.includes(MESSAGES.en.usage), `${args.join(' ')}: usage`)
    assert.doesNotMatch(refused.stderr, JAPANESE, args.join(' '))
    assert.ok(!existsSync(join(root, 'x-app')) && !existsSync(join(root, 'one')), args.join(' '))
  }
  assert.ok(
    english('a-file', '--yes').stderr.startsWith(`${join(root, 'a-file')} is a file. Use another`),
  )
  const busyHere = workdir('busy-en')
  writeFileSync(join(busyHere, 'notes.txt'), 'keep')
  assert.match(
    runWith({}, busyHere, '--lang', 'en', '.', '--yes').stderr,
    /^The current folder is not empty \(/,
  )
}

const checkSummaries = () => {
  const problems = []
  for (const language of LANGUAGES) {
    for (const combo of [...COMBOS, PLATFORM_COMBO]) {
      const work = workdir(`summary-${language}-${combo.name}`)
      const shown = createWith(
        language,
        work,
        'my-app',
        '--no-expo',
        ...publishArgs(combo, false),
        ...(combo.platform ? ['--platform', combo.platform] : []),
      )
      assert.ok(
        !shown.includes('Done. Next:'),
        `${language} ${combo.name}: Done. Next: の行は出さない`,
      )
      assert.equal(JAPANESE.test(shown), language === 'ja', `${language} ${combo.name}`)
      const readme = readText(work, 'my-app/README.md')
      const headings = new Set([...readme.matchAll(/^#{1,6} (.+)$/gm)].map(([, title]) => title))
      const quoted =
        language === 'ja'
          ? [...shown.matchAll(/README\.md の「([^」]+)」/g)]
          : [...shown.matchAll(/README\.md, under "([^"]+)"/g)]
      assert.ok(quoted.length > 0, `${language} ${combo.name}: README の節を指す案内`)
      for (const [, title] of quoted)
        if (!headings.has(title))
          problems.push(
            `${language} ${combo.name}: 案内が指す「${title}」が、README の見出しに無い`,
          )
    }
  }
  assert.deepEqual(
    problems.filter((problem) => problem.startsWith('ja ')),
    [],
    '日本語の案内が指す節',
  )
  soft(
    '英語の案内が指す README の節',
    problems.filter((problem) => problem.startsWith('en ')),
  )
}

const checkJapaneseBuilds = () => {
  for (const combo of TARGET_COMBOS) {
    const flags = [
      ...publishArgs(combo, false),
      ...(combo.platform ? ['--platform', combo.platform] : []),
    ]
    const [named, chosen] = ['named', 'chosen'].map((kind) => {
      const work = workdir(`ja-${kind}-${combo.name}`)
      if (kind === 'named') createWith('ja', work, 'my-app', '--no-expo', ...flags)
      else create(work, 'my-app', '--no-expo', ...flags)
      return join(work, 'my-app')
    })
    const only = (dir) =>
      Object.fromEntries(
        Object.entries(snapshot(dir)).filter(([path]) => !SECRET_FILES.includes(basename(path))),
      )
    assert.deepEqual(
      only(named),
      only(chosen),
      `${combo.name}: --lang ja と、言語の設定が ja のとき`,
    )
    assert.deepEqual(
      filesOf(named).filter((file) => ENGLISH_DOC.test(file)),
      [],
      `${combo.name}: 日本語のアプリに .en.md を入れない`,
    )
  }
}

const englishApp = (kind, combo, expo) => {
  const work = workdir(`${kind}-${combo.name}-${expo ? 'expo' : 'plain'}`)
  create(
    work,
    'my-app',
    '--lang',
    kind,
    expo ? '--expo' : '--no-expo',
    ...publishArgs(combo, false),
    ...(combo.platform ? ['--platform', 'my-platform'] : []),
  )
  return join(work, 'my-app')
}

const docStructureProblems = (jaDir, enDir, where) => {
  const problems = []
  for (const file of filesOf(jaDir).filter((path) => isDoc(path))) {
    const label = relative(jaDir, file)
    const other = join(enDir, label)
    if (!existsSync(other)) {
      problems.push(`${where}: ${label} が英語のアプリに無い`)
      continue
    }
    const english = readText(other)
    const left = japaneseLine(english)
    if (left)
      problems.push(`${where}: ${label} に日本語の字が残っている: ${left.trim().slice(0, 60)}`)
    problems.push(
      ...sameOutline(outlineOf(readText(file)), outlineOf(english), `${where}: ${label}`),
    )
  }
  return problems
}

const ENGLISH_DEPLOY_SECTIONS = {
  cloudflare: 'Deploy to Cloudflare',
  aws: 'Deploy to AWS',
  node: 'Deploy to a Node.js server',
}
const ENGLISH_README_HEADINGS = [
  'Run locally',
  'Common commands',
  'Working with an AI',
  'What it does',
  'About the template',
  "What's included",
]

const englishHeadingOf = (jaFile, jaHeading) => {
  const ja = outlineOf(readText(jaFile)).headings
  const en = outlineOf(readText(jaFile.replace(/\.md$/, '.en.md'))).headings
  return en[ja.findIndex(({ text }) => text === jaHeading)].text
}

const checkEnglishDocs = (dir, { deploy, db, expo }) => {
  const where = `${deploy}-${db}`
  const readme = readText(dir, 'README.md')
  assert.ok(
    readme.startsWith('# my-app\n\n('),
    `${where}: README starts with the title and a one-line description`,
  )
  assert.deepEqual(
    [...readme.matchAll(/^## (.+)$/gm)].slice(0, 6).map(([, heading]) => heading),
    ENGLISH_README_HEADINGS,
  )
  assert.ok(readme.includes('git push -u origin main'), `${where}: git push`)
  for (const [other, section] of Object.entries(ENGLISH_DEPLOY_SECTIONS))
    assert.equal(readme.includes(section), other === deploy, `${where}: README: ${section}`)
  assert.equal(/pglite|54320/i.test(readme), hasPglite({ deploy, db }), `${where}: README: PGlite`)
  assert.doesNotMatch(readme, OTHER_DB_WORDS[db], `${where}: README: words of the other database`)
  assert.deepEqual(
    [
      ...new Set(
        [...readme.matchAll(/Node\.js (\d+(?:\.\d+)?) or later/g)].map(([, version]) => version),
      ),
    ],
    [NODE_MAJOR],
    `${where}: README: one Node.js version, the same for every deploy target`,
  )
  assert.ok(
    !readme.split('\n').some((line) => TAGGED_LINE.test(line)),
    `${where}: README: no row tags left`,
  )
  assert.match(readme, /Ctrl\+C/, `${where}: README: how to stop pnpm dev`)
  const titles = titlesOf(readme)
  const pointer = readme
    .split('\n')
    .find((line) => line.startsWith('- How the database runs locally'))
  assert.ok(pointer, `${where}: README: pointer to the local database`)
  for (const [, section] of pointer.matchAll(/"([^"]+)"/g))
    assert.ok(
      titles.has(section),
      `${where}: README points to "${section}", which is not a heading`,
    )
  checkSampleList(
    dir,
    expo,
    `## ${englishHeadingOf(join(HERE, 'template/README.md'), SAMPLE_HEADING.slice(3, -1))}\n`,
  )
  for (const file of [RULES, 'README.md'])
    assert.ok(
      readText(dir, file).includes("c.var.di.get('"),
      `${where}: ${file}: how to get a dependency`,
    )
  for (const file of [RULES, 'README.md'])
    assert.ok(readText(dir, file).includes('pnpm score'), `${where}: ${file}: pnpm score`)
}

const checkEnglishBuilds = async () => {
  const docProblems = []
  const formatDocProblems = []
  for (const combo of TARGET_COMBOS)
    for (const expo of combo.platform ? [false] : [false, true]) {
      const where = `${combo.name}（Expo ${expo ? 'あり' : 'なし'}）`
      const ja = englishApp('ja', combo, expo)
      const en = englishApp('en', combo, expo)
      checkGeneratorPackage(ja, 'ja')
      checkGeneratorPackage(en, 'en')
      if (!combo.platform && !englishTitleChecked) {
        englishTitleChecked = true
        checkEnglishSpecTitle(en)
        checkEnglishPlan(en)
      }
      const jaFiles = filesOf(ja).map((file) => relative(ja, file))
      const enFiles = filesOf(en).map((file) => relative(en, file))
      assert.deepEqual(
        enFiles.sort(),
        jaFiles.sort(),
        `${where}: 英語と日本語で、ファイルの一覧が同じ`,
      )
      assert.deepEqual(
        enFiles.filter((path) => ENGLISH_DOC.test(path)),
        [],
        `${where}: 英語のアプリに .en.md を入れない`,
      )
      const changed = []
      for (const label of jaFiles.filter((path) => !SECRET_FILES.includes(basename(path)))) {
        if (isDoc(label)) continue
        const original = readText(ja, label)
        const english = readText(en, label)
        if (isJapaneseLocale(label)) {
          assert.equal(english, original, `${where}: ${label} は、英語のアプリでも日本語のまま`)
          continue
        }
        assert.equal(
          english,
          translated(original, CODE_TRANSLATIONS).replaceAll(' g --lang ja"', ' g --lang en"'),
          `${where}: ${label} は、日本語のファイルに対応表を当てたもの（と、g の言語）と同じ`,
        )
        assert.equal(
          japaneseLine(english),
          undefined,
          `${where}: ${label} に日本語の字が残っている`,
        )
        if (english !== original) changed.push(label)
      }
      assert.ok(changed.length > 0, `${where}: 対応表で変わるファイルがある`)
      checkSyntax(
        en,
        filesOf(en).filter((file) => !SECRET_FILES.includes(basename(file))),
      )
      const formatProblems = await formatProblemsOf(en, (label) => !isDoc(label))
      assert.deepEqual(formatProblems, [], `${where}: 英語のアプリの整形`)
      const docsFormat = await formatProblemsOf(en, (label) => isDoc(label))
      formatDocProblems.push(...docsFormat.map((problem) => `${where}: ${problem}`))
      docProblems.push(...docStructureProblems(ja, en, where))
      if (!combo.platform) checkEnglishDocs(en, { ...combo, expo })
      checkHonoCli(en, combo, 'en')
      checkAgents(en, 'en')
      checkPlaybook(en, combo.deploy, 'en')
    }
  soft('英語で作ったアプリの説明書き（.md）', docProblems)
  soft('英語で作ったアプリの説明書きの整形', formatDocProblems)
}

const sourcesBefore = SOURCES.map(snapshot)

try {
  writeCommand(fakeBin, 'pnpm', [
    'echo "$(pwd -P) $* git=$([ -d .git ] && echo yes || echo no)" >> "$FAKE_PNPM_LOG"',
    'echo "fake-pnpm $*"',
    'exit "$FAKE_PNPM_EXIT"',
  ])
  const gitPath = execFileSync('sh', ['-c', 'command -v git'], { encoding: 'utf8' }).trim()
  writeCommand(bareBin, 'git', [`exec "${gitPath}" "$@"`])
  mkdirSync(published)
  symlinkSync(join(HERE, 'node_modules'), join(published, 'node_modules'))
  for (const file of ['index.mjs', 'language.mjs', 'package.json', 'translations.json'])
    cpSync(join(HERE, file), join(published, file))
  cpSync(join(HERE, 'generate'), join(published, 'generate'), { recursive: true })
  for (const source of SOURCES)
    cpSync(source, join(published, basename(source)), { recursive: true })
  checkVersionsAgree()
  checkNodeVersions()
  checkReadmeTags()
  checkPlanHeadings()
  checkNoPlaceholderInTables()
  checkTargetFolders()
  checkPackedFiles()
  checkOverlayRules()
  checkMessages()
  checkCodeTranslations()
  soft('説明書きの対応（.md と .en.md）', docPairProblems())
  soft('同じ日本語の見出しは、全部のファイルで、同じ英語', headingProblems())
  checkLanguageChoice()
  checkSummaries()
  checkJapaneseBuilds()
  await checkEnglishBuilds()
  await checkPlanFormat()

  const help = run(root, '--help')
  assert.equal(help.status, 0)
  for (const option of [
    '--deploy cloudflare|aws|node',
    '--db',
    '--docker-db',
    '--no-expo',
    '--expo',
    '--platform',
    '--no-install',
    '--yes',
    '--help',
  ])
    assert.ok(help.stdout.includes(option), option)
  for (const removed of ['--aws', '--node'])
    assert.ok(!help.stdout.includes(removed), `${removed} は消えた`)
  for (const text of [
    'どこにデプロイしますか？',
    'DB はどうしますか？',
    'RDS',
    'pnpm deploy:cf',
    'pnpm deploy:aws:local',
    'pnpm build:node',
  ])
    assert.ok(help.stdout.includes(text), text)
  assert.equal(run(root, '-h').stdout, help.stdout)
  assert.ok(help.stdout.split('\n')[0].endsWith(' [--no-install] [--yes]'), '使い方の 1 行目')

  for (const [args, message] of [
    [['--nope'], '知らないオプションです: --nope'],
    [['--aws'], '--aws は、--deploy aws になりました'],
    [['--node'], '--node は、--deploy node になりました'],
  ]) {
    const unknown = run(root, ...args, 'nope-app', '--yes')
    assert.equal(unknown.status, 1, args.join(' '))
    assert.ok(unknown.stderr.startsWith(`${message}\n`), args.join(' '))
    assert.ok(unknown.stderr.includes('使い方'), args.join(' '))
    assert.ok(!existsSync(join(root, 'nope-app')), args.join(' '))
  }

  for (const [args, message] of [
    [['--yes', '--db'], '--db には、値が要ります'],
    [['--deploy', '--yes'], '--deploy には、値が要ります'],
    [['--yes=1'], '--yes には、値を付けられません'],
  ])
    assert.ok(run(root, 'bad-value-app', ...args).stderr.startsWith(`${message}\n`), args.join(' '))
  assert.ok(!existsSync(join(root, 'bad-value-app')))

  for (const args of [['--db', 'mysql'], ['--db=mysql'], ['--yes', '--db']]) {
    const badDb = run(root, 'bad-db-app', ...args)
    assert.equal(badDb.status, 1, args.join(' '))
    assert.ok(badDb.stderr.includes('--db'), args.join(' '))
    assert.ok(badDb.stderr.includes('使い方'), args.join(' '))
    assert.ok(!existsSync(join(root, 'bad-db-app')), args.join(' '))
  }

  for (const args of [['--deploy', 'gcp'], ['--deploy=gcp'], ['--yes', '--deploy']]) {
    const badDeploy = run(root, 'bad-deploy-app', ...args)
    assert.equal(badDeploy.status, 1, args.join(' '))
    assert.ok(badDeploy.stderr.includes('--deploy'), args.join(' '))
    assert.ok(badDeploy.stderr.includes('使い方'), args.join(' '))
    assert.ok(!existsSync(join(root, 'bad-deploy-app')), args.join(' '))
  }
  assert.ok(run(root, 'bad-deploy-app', '--deploy', 'gcp').stderr.includes('cloudflare・aws・node'))

  for (const [args, option] of [
    [['--db', 'sqlite', '--deploy', 'aws'], '--deploy aws'],
    [['--db=sqlite', '--deploy=aws'], '--deploy aws'],
    [['--db=sqlite', '--docker-db'], '--docker-db'],
    [['--deploy', 'node', '--docker-db', '--db', 'sqlite'], '--docker-db'],
  ]) {
    const refused = run(root, 'postgres-only-app', ...args, '--yes')
    assert.equal(refused.status, 1, args.join(' '))
    assert.ok(refused.stderr.includes(option), args.join(' '))
    assert.ok(refused.stderr.includes('--db sqlite とは一緒に使えません'), args.join(' '))
    assert.ok(refused.stderr.includes('使い方'), args.join(' '))
    assert.ok(!existsSync(join(root, 'postgres-only-app')), args.join(' '))
  }

  const awsDockerDb = run(root, 'aws-docker-db-app', '--deploy', 'aws', '--docker-db', '--yes')
  assert.equal(awsDockerDb.status, 1)
  assert.ok(awsDockerDb.stderr.includes('Floci の RDS（PostgreSQL）なので、一緒には使えません'))
  assert.ok(awsDockerDb.stderr.includes('使い方'))
  assert.ok(!existsSync(join(root, 'aws-docker-db-app')))

  const twoFolders = run(root, 'one', 'two', '--yes')
  assert.equal(twoFolders.status, 1)
  assert.match(twoFolders.stderr, /1 つだけ/)
  assert.ok(!existsSync(join(root, 'one')))

  writeFileSync(join(root, 'a-file'), 'x')
  const fileName = run(root, 'a-file', '--yes')
  assert.equal(fileName.status, 1)
  assert.ok(fileName.stderr.startsWith(`${join(root, 'a-file')} は、ファイルです。`))

  const emptyName = workdir('empty-name')
  create(emptyName, '')
  assert.ok(existsSync(join(emptyName, 'my-app/package.json')))
  assert.ok(!existsSync(join(emptyName, 'package.json')))

  const expoWork = workdir('expo')
  const shown = create(expoWork, 'Shop App', '--expo')
  checkProject(join(expoWork, 'Shop App'), { name: 'shop-app', expo: true })
  assert.ok(shown.includes('cd "Shop App"'))
  assert.ok(
    shown.includes(
      'アプリの名前は「shop-app」にしました（フォルダの名前「Shop App」のままでは、アプリの名前に使えないため）。',
    ),
  )
  assert.ok(existsSync(join(expoWork, 'Shop App', '.git')))
  assert.equal(branchOf(join(expoWork, 'Shop App')), 'main')
  assert.ok(!shown.includes('git init はしていません'))
  const sameName = create(expoWork, 'with-default-expo')
  assert.ok(existsSync(join(expoWork, 'with-default-expo/apps/mobile/App.tsx')))
  assert.ok(!sameName.includes('アプリの名前は'))

  const plainWork = workdir('plain')
  create(plainWork, 'Shop App', '--no-expo')
  checkProject(join(plainWork, 'Shop App'), { name: 'shop-app', expo: false })
  checkOnlyExpoRemoved(join(expoWork, 'Shop App'), join(plainWork, 'Shop App'))
  const nonEmpty = run(plainWork, 'Shop App', '--yes')
  assert.equal(nonEmpty.status, 1)
  assert.match(nonEmpty.stderr, /空ではありません/)

  create(plainWork, '日本語', '--no-expo')
  assert.equal(readJson(plainWork, '日本語', 'package.json').name, 'my-app')
  assert.ok(
    readText(plainWork, '日本語', 'apps/api/src/auth.ts').includes("cookiePrefix: 'my-app'"),
  )

  const long = 'a-very-long-project-name-for-the-customer-support-dashboard'
  create(plainWork, long)
  assert.equal(
    readJson(plainWork, long, 'package.json').name,
    'a-very-long-project-name-for-the-custome',
  )
  create(plainWork, '2026-app', '--no-expo')
  checkProject(join(plainWork, '2026-app'), { name: 'app-2026-app', expo: false })

  for (const combo of COMBOS)
    for (const name of EDGE_NAMES) {
      const work = workdir(`${combo.name}-${name.length}`)
      create(work, name, '--expo', ...publishArgs(combo, true))
      await checkFormatted(join(work, name), `${combo.name}（名前 ${name.length} 字）`)
    }

  const combosWork = workdir('combos')
  for (const combo of COMBOS) {
    const { deploy, db, dockerDb } = combo
    const dirs = {}
    for (const expo of [false, true]) {
      const name = expo ? `${combo.name}-expo` : combo.name
      const dir = join(combosWork, name)
      dirs[expo] = dir
      const shownCombo = create(
        combosWork,
        name,
        expo ? '--expo' : '--no-expo',
        ...publishArgs(combo, expo),
      )
      checkProject(dir, { name, expo, deploy, db, dockerDb })
      await checkFormatted(dir, `${name}（Expo ${expo ? 'あり' : 'なし'}）`)
      for (const [text, expected] of [
        [DB_NOTES.postgres, db === 'postgres'],
        [DB_NOTES.sqlite, db === 'sqlite'],
        ['PGlite', hasPglite({ deploy, db }) && !dockerDb],
        ['compose.dev.yaml', dockerDb],
        ['Floci の RDS（PostgreSQL）につなぎます', deploy === 'aws'],
        ['SQLite（D1）', deploy === 'cloudflare' && db === 'sqlite'],
        ['SQLite（libSQL）', deploy === 'node' && db === 'sqlite'],
        ['「Cloudflare に公開する」', deploy === 'cloudflare'],
        ['「AWS に公開する」', deploy === 'aws'],
        ['「Node.js のサーバで公開する」', deploy === 'node'],
        ['pnpm deploy:cf', deploy === 'cloudflare'],
        ['pnpm deploy:aws:local', deploy === 'aws'],
        ['pnpm build:node のあと pnpm start', deploy === 'node'],
        ['RDS', deploy === 'aws'],
        ['.env.aws', deploy === 'aws'],
        ['apps/api/.dev.vars', deploy === 'cloudflare'],
        ['apps/api/.env.deploy', deploy === 'cloudflare'],
        ['手元用の秘密を .env に', deploy !== 'cloudflare'],
        ['DATABASE_URL に', deploy === 'cloudflare' && db === 'postgres'],
        [`http://localhost:${PORTS.api}/api/health`, deploy === 'cloudflare'],
        [`画面も API も http://localhost:${PORTS.web} で開きます`, deploy !== 'cloudflare'],
        ['pnpm db:studio', true],
      ])
        assert.equal(shownCombo.includes(text), expected, `${name}: ${text}`)
      if (deploy !== 'cloudflare')
        assert.doesNotMatch(shownCombo.replaceAll(dir, ''), NOT_CLOUDFLARE, `${name} の案内`)
    }
    checkOnlyExpoRemoved(dirs[true], dirs[false])
  }

  checkPlatformDropsOnlyDocs()
  const platformWork = workdir('platform')
  const platformShown = create(platformWork, 'Shop App', '--platform', 'acme')
  const platformDir = join(platformWork, 'Shop App')
  checkPlatformProject(platformDir, { name: 'shop-app', platform: 'acme' })
  await checkPlatformScoreItems(platformDir)
  await checkFormatted(platformDir, 'プラットフォームにつなぐアプリ')
  for (const [text, expected] of [
    ['ログインは、プラットフォーム（acme）が持ちます', true],
    [`http://localhost:${PLATFORM_PORTS.web}`, true],
    [`http://localhost:${PLATFORM_PORTS.api}`, true],
    ['PLATFORM_SECRET は空です', true],
    ['README.md の「ログインを設定する」', true],
    ['pnpm deploy:cf', true],
    ['BETTER_AUTH', false],
    ['スマホアプリ（Expo）は別のターミナル', false],
  ])
    assert.equal(platformShown.includes(text), expected, `platform の案内: ${text}`)
  assert.ok(existsSync(join(platformDir, '.git')))
  assert.equal(branchOf(platformDir), 'main')
  create(workdir('platform-joined'), 'joined-app', '--platform=acme', '--no-expo')
  for (const platform of PLATFORM_NAMES.slice(1))
    for (const name of EDGE_NAMES) {
      const work = workdir(`platform-${platform.length}-${name.length}`)
      create(work, name, `--platform=${platform}`)
      await checkFormatted(
        join(work, name),
        `プラットフォーム ${platform.length} 字・名前 ${name.length} 字`,
      )
      checkPlatformNames(join(work, name), platform)
    }

  for (const [args, option] of [
    [['--deploy', 'aws'], '--deploy aws'],
    [['--deploy=node'], '--deploy node'],
    [['--db', 'postgres'], '--db postgres'],
    [['--db=postgres'], '--db postgres'],
    [['--docker-db'], '--docker-db'],
    [['--expo'], '--expo'],
  ]) {
    const refused = run(root, 'platform-refused-app', '--platform', 'acme', ...args, '--yes')
    assert.equal(refused.status, 1, args.join(' '))
    assert.ok(refused.stderr.includes(`${option} とは一緒に使えません`), args.join(' '))
    assert.ok(refused.stderr.includes('Cloudflare + SQLite'), args.join(' '))
    assert.ok(refused.stderr.includes('使い方'), args.join(' '))
    assert.ok(!existsSync(join(root, 'platform-refused-app')), args.join(' '))
  }
  for (const bad of ['Acme', '-a', 'a-', 'a_b', 'a--b', '1a', 'b'.repeat(41), 'あ', '']) {
    const refused = run(root, 'platform-refused-app', `--platform=${bad}`, '--yes')
    assert.equal(refused.status, 1, bad)
    assert.ok(refused.stderr.includes('--platform'), bad)
    assert.ok(refused.stderr.includes('使い方'), bad)
    assert.ok(!existsSync(join(root, 'platform-refused-app')), bad)
  }
  const noValue = run(root, 'platform-refused-app', '--yes', '--platform')
  assert.equal(noValue.status, 1)
  assert.ok(noValue.stderr.includes('--platform') && noValue.stderr.includes('使い方'))
  create(
    workdir('platform-explicit'),
    'explicit-app',
    '--platform',
    'acme',
    '--deploy',
    'cloudflare',
    '--db',
    'sqlite',
    '--no-expo',
  )

  const hereWork = workdir('Here App')
  const hereShown = create(hereWork, '.', '--no-expo')
  checkProject(hereWork, { name: 'here-app', expo: false })
  assert.doesNotMatch(hereShown, /\bcd\b/)
  assert.ok(existsSync(join(hereWork, '.git')))
  assert.equal(branchOf(hereWork), 'main')
  assert.ok(!hereShown.includes('git init はしていません'))

  const binary = Buffer.from([0xff, 0xfe, 0x00, 0x80])
  const gitOnly = workdir('git-only')
  execFileSync('git', ['init', '-q'], { cwd: gitOnly, env })
  writeFileSync(join(gitOnly, '.git', 'binary'), binary)
  assert.equal(branchOf(gitOnly), 'master')
  const gitOnlyShown = create(gitOnly, '.', '--no-expo')
  assert.ok(existsSync(join(gitOnly, 'package.json')))
  assert.equal(branchOf(gitOnly), 'main')
  assert.doesNotMatch(gitOnlyShown, /\bcd\b/)
  assert.ok(!gitOnlyShown.includes('git init はしていません'))
  assert.deepEqual(readFileSync(join(gitOnly, '.git', 'binary')), binary)

  const realParent = workdir('real-parent')
  mkdirSync(join(realParent, 'app'))
  execFileSync('git', ['init', '-q'], { cwd: join(realParent, 'app'), env })
  symlinkSync(realParent, join(root, 'link-parent'))
  const linkShown = create(root, 'link-parent/app', '--no-expo')
  assert.ok(existsSync(join(realParent, 'app/package.json')))
  assert.ok(!linkShown.includes('git init はしていません'))
  assert.equal(branchOf(join(realParent, 'app')), 'main')

  const committed = workdir('git-committed')
  execFileSync('git', ['init', '-q'], { cwd: committed, env })
  execFileSync('git', ['symbolic-ref', 'HEAD', 'refs/heads/trunk'], { cwd: committed, env })
  execFileSync('git', [...COMMIT_IDENTITY, 'commit', '-q', '--allow-empty', '-m', 'first'], {
    cwd: committed,
    env,
  })
  create(committed, '.', '--no-expo')
  assert.ok(existsSync(join(committed, 'package.json')))
  assert.equal(branchOf(committed), 'trunk')

  const dsStoreOnly = workdir('ds-store-only')
  writeFileSync(join(dsStoreOnly, '.DS_Store'), binary)
  create(dsStoreOnly, '.', '--no-expo')
  assert.ok(existsSync(join(dsStoreOnly, 'package.json')))
  assert.equal(branchOf(dsStoreOnly), 'main')
  assert.deepEqual(readFileSync(join(dsStoreOnly, '.DS_Store')), binary)

  const busy = workdir('busy')
  writeFileSync(join(busy, 'notes.txt'), 'keep')
  const busyResult = run(busy, '.', '--yes')
  assert.equal(busyResult.status, 1)
  assert.match(busyResult.stderr, /今のフォルダは空ではありません/)
  assert.deepEqual(readdirSync(busy), ['notes.txt'])

  const home = workdir('home')
  const runAtHome = (cwd, ...args) =>
    runWith({ HOME: home, USERPROFILE: home }, cwd, ...args, '--yes', '--no-install')
  const desktop = join(home, 'Desktop')
  mkdirSync(desktop)
  writeFileSync(join(desktop, '.DS_Store'), 'x')
  for (const [cwd, args, left] of [
    [desktop, ['.'], ['.DS_Store']],
    [home, ['.'], ['Desktop']],
    [home, ['Desktop'], ['Desktop']],
  ]) {
    const refused = runAtHome(cwd, ...args)
    assert.equal(refused.status, 1, `${cwd} ${args.join(' ')}`)
    assert.match(refused.stderr, /ここには作りません/)
    assert.deepEqual(readdirSync(cwd), left)
  }
  assert.deepEqual(readdirSync(desktop), ['.DS_Store'])
  const underHome = join(home, 'my-project')
  mkdirSync(underHome)
  assert.equal(runAtHome(underHome, '.', '--no-expo').status, 0)
  assert.ok(existsSync(join(underHome, 'package.json')))
  assert.ok(existsSync(join(underHome, '.git')))
  assert.equal(branchOf(underHome), 'main')
  assert.equal(runAtHome(desktop, 'app', '--no-expo').status, 0)
  assert.ok(existsSync(join(desktop, 'app/.git')))
  assert.equal(branchOf(join(desktop, 'app')), 'main')
  assert.ok(!existsSync(join(desktop, '.git')))

  const insideWork = workdir('inside-git')
  execFileSync('git', ['init', '-q'], { cwd: insideWork, env })
  const insideShown = create(insideWork, 'sub/app', '--no-expo')
  assert.ok(existsSync(join(insideWork, 'sub/app/package.json')))
  assert.ok(!existsSync(join(insideWork, 'sub/app/.git')))
  assert.ok(insideShown.includes('git init はしていません'))
  assert.ok(insideShown.includes('cd sub/app'))
  assert.equal(branchOf(insideWork), 'master')
  const insideHere = join(insideWork, 'here')
  mkdirSync(insideHere)
  const insideHereShown = create(insideHere, '.', '--no-expo')
  assert.ok(existsSync(join(insideHere, 'package.json')))
  assert.ok(!existsSync(join(insideHere, '.git')))
  assert.ok(insideHereShown.includes('git init はしていません'))
  assert.doesNotMatch(insideHereShown, /\bcd\b/)

  const installWork = workdir('install')
  const nextSteps = (...steps) => `次に:\n${steps.map((step) => `  ${step}\n`).join('')}\n`
  const installed = runLogged({}, installWork, 'app', '--no-expo', '--yes')
  assert.equal(installed.result.status, 0, installed.result.stderr)
  assert.deepEqual(installed.calls, [`${join(installWork, 'app')} install git=yes`])
  assert.match(installed.result.stdout, /fake-pnpm install\n[\s\S]*できました/)
  assert.ok(installed.result.stdout.includes(nextSteps('cd app', 'pnpm dev')))
  assert.doesNotMatch(installed.result.stdout, /起動しますか/)

  const skipped = runLogged({}, installWork, 'skipped', '--no-expo', '--yes', '--no-install')
  assert.equal(skipped.result.status, 0, skipped.result.stderr)
  assert.deepEqual(skipped.calls, [])
  assert.ok(skipped.result.stdout.includes(nextSteps('cd skipped', 'pnpm install', 'pnpm dev')))

  const piped = runLogged({}, installWork, 'piped', '--no-expo')
  assert.equal(piped.result.status, 0, piped.result.stderr)
  assert.deepEqual(piped.calls, [`${join(installWork, 'piped')} install git=yes`])
  assert.doesNotMatch(piped.result.stdout, /起動しますか/)

  const missing = runWith({ PATH: bareBin }, installWork, 'missing', '--no-expo', '--yes')
  assert.equal(missing.status, 0, missing.stderr)
  assert.ok(missing.stdout.includes(nextSteps('cd missing', 'pnpm install', 'pnpm dev')))
  assert.ok(missing.stdout.includes('npm install -g pnpm'))
  assert.ok(existsSync(join(installWork, 'missing/.git')))

  const noGit = runLogged({ PATH: fakeBin }, installWork, 'no-git', '--no-expo', '--yes')
  assert.equal(noGit.result.status, 0, noGit.result.stderr)
  assert.deepEqual(noGit.calls, [])
  assert.ok(noGit.result.stdout.includes(nextSteps('cd no-git', 'pnpm install', 'pnpm dev')))
  assert.ok(noGit.result.stdout.includes('git が見つからなかったので'))
  assert.ok(existsSync(join(installWork, 'no-git/package.json')))

  const failed = runLogged({ FAKE_PNPM_EXIT: '3' }, installWork, 'failed', '--no-expo', '--yes')
  assert.equal(failed.result.status, 1)
  assert.deepEqual(failed.calls, [`${join(installWork, 'failed')} install git=yes`])
  assert.match(failed.result.stderr, /pnpm install に失敗しました（終了コード 3）/)
  assert.ok(failed.result.stderr.includes('cd failed && pnpm install'))
  assert.ok(existsSync(join(installWork, 'failed/package.json')))
  assert.doesNotMatch(failed.result.stdout, /できました/)

  const hereDoneDir = workdir('install-here-done')
  const hereDone = runLogged({}, hereDoneDir, '.', '--no-expo', '--yes')
  assert.equal(hereDone.result.status, 0, hereDone.result.stderr)
  assert.deepEqual(hereDone.calls, [`${hereDoneDir} install git=yes`])
  assert.ok(hereDone.result.stdout.includes(nextSteps('pnpm dev')))

  const hereFailedDir = workdir('install-here-failed')
  const hereFailed = runLogged({ FAKE_PNPM_EXIT: '3' }, hereFailedDir, '.', '--no-expo', '--yes')
  assert.equal(hereFailed.result.status, 1)
  assert.deepEqual(hereFailed.calls, [`${hereFailedDir} install git=yes`])
  assert.ok(hereFailed.result.stderr.includes(': pnpm install'))
  assert.doesNotMatch(hereFailed.result.stderr, /\bcd\b/)

  assert.equal(new Set(secrets).size, secrets.length)
  assert.deepEqual(SOURCES.map(snapshot), sourcesBefore)
  if (softFailures.length === 0) console.log('ok')
  else {
    for (const { name, problems } of softFailures)
      console.error(
        `落ちている確かめ: ${name}（${problems.length} 件）\n${problems
          .slice(0, 25)
          .map((problem) => `  - ${problem}`)
          .join('\n')}${problems.length > 25 ? '\n  - …' : ''}`,
      )
    process.exitCode = 1
  }
} finally {
  rmSync(root, { recursive: true, force: true })
}
