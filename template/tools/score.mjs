import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { SCORE_ITEMS, SCORE_TARGET, scoreOf } from '../apps/api/src/limits.ts'

const CONCISE_RULES = {
  complexity: ['込み入った処理', 10],
  'max-depth': ['深い入れ子', 3],
  'max-lines-per-function': ['長い関数', { max: 60, skipBlankLines: true, skipComments: true }],
  'max-lines': ['長いファイル', { max: 300, skipBlankLines: true, skipComments: true }],
  'max-params': ['引数が多い関数', 4],
}

const KEY_POINTS = [
  ['API と画面のつなぎ方', /RPC|フック|hook/i],
  ['データの読み書き', /model|DB|Drizzle/i],
  ['認証', /認証|ログイン|auth|require/i],
]

const RULES_HEADING = /コード規約|決まり|規約|rules|conventions/i
const BULLET = /^\s*([-*+]|\d+\.)\s/
const GUARD_RULE = /^(no-restricted-imports|@typescript-eslint\/no-restricted-imports|local\/.*)$/
const SCREEN_FILE = /^apps\/web\/src\/.*\.tsx$/
const ROUTE_FILE = /^apps\/api\/src\/routes\/.*\.ts$/
const TEST_FILE = /(^|\/)tests(\/|$)|\.(test|spec)\.[^/]+$|(^|\/)test\.mjs$/

const { values } = parseArgs({ options: { json: { type: 'boolean' }, root: { type: 'string' } } })
const root = resolve(values.root ?? join(import.meta.dirname, '..'))

const run = (command, args) => {
  const done = spawnSync(command, args, { cwd: root, encoding: 'utf8', maxBuffer: 2 ** 30 })
  if (done.error) throw new Error(`${command} を起動できません（${done.error.message}）`)
  return done
}

const eslint = (args) => run(join(root, 'node_modules/.bin/eslint'), args)

const points = (value) => Math.max(0, Math.round(value))

const succeeds = (script) => run('pnpm', [script]).status === 0

const scriptsOf = () => JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts ?? {}

const concise = ({ results }) => {
  const counts = {}
  for (const { messages } of results)
    for (const { ruleId } of messages)
      if (ruleId in CONCISE_RULES) counts[ruleId] = (counts[ruleId] ?? 0) + 1
  const lines = results.reduce(
    (sum, { filePath }) => sum + readFileSync(filePath, 'utf8').split('\n').length,
    0,
  )
  const found = Object.values(counts).reduce((sum, count) => sum + count, 0)
  const density = (found * 1000) / lines
  const kinds = Object.entries(counts).map(([id, count]) => `${CONCISE_RULES[id][0]} ${count}`)
  return {
    score: points(100 - 5 * density),
    note: `1,000 行あたりの違反 ${density.toFixed(1)} 件（${kinds.join('・') || 'なし'}）。${results.length} ファイル・${lines.toLocaleString('en-US')} 行を測った`,
  }
}

const noDuplication = ({ files }) => {
  const out = mkdtempSync(join(tmpdir(), 'score-'))
  try {
    const done = run(join(import.meta.dirname, '../node_modules/.bin/jscpd'), [
      ...['--min-lines', '5', '--min-tokens', '50', '--no-gitignore', '--silent', '--no-tips'],
      ...['--reporters', 'json', '--output', out, ...files],
    ])
    if (done.status !== 0) throw new Error(`jscpd が失敗しました（${done.stderr.trim()}）`)
    const { total } = JSON.parse(readFileSync(join(out, 'jscpd-report.json'), 'utf8')).statistics
    return {
      score: points(100 - 10 * total.percentage),
      note: `重複 ${total.percentage.toFixed(2)}%（${total.lines} 行のうち ${total.duplicatedLines} 行・${total.clones} か所）`,
    }
  } finally {
    rmSync(out, { recursive: true, force: true })
  }
}

const rulesBullets = (markdown) => {
  const bullets = []
  let depth = 0
  for (const line of markdown.split('\n')) {
    const heading = /^(#{1,6})\s+(.*)/.exec(line)
    if (heading) {
      if (heading[1].length <= depth) depth = 0
      if (!depth && RULES_HEADING.test(heading[2])) depth = heading[1].length
    } else if (depth && BULLET.test(line)) bullets.push(line)
  }
  return bullets.join('\n')
}

const guarded = (file) => {
  if (!file) return false
  const done = eslint(['--print-config', file])
  if (done.status !== 0)
    throw new Error(`eslint --print-config が失敗しました（${done.stderr.trim()}）`)
  return Object.entries(JSON.parse(done.stdout).rules).some(
    ([id, setting]) => GUARD_RULE.test(id) && ![0, 'off'].includes([setting].flat()[0]),
  )
}

const keyRules = ({ files }) => {
  const documents = ['CLAUDE.md', 'AGENTS.md']
    .filter((name) => existsSync(join(root, name)))
    .map((name) => readFileSync(join(root, name), 'utf8'))
  const bullets = rulesBullets(documents.join('\n'))
  const missing = KEY_POINTS.filter(([, pattern]) => !pattern.test(bullets)).map(([name]) => name)
  const [screen, route] = [SCREEN_FILE, ROUTE_FILE].map((pattern) =>
    guarded(files.find((file) => pattern.test(file))),
  )
  const documented = (KEY_POINTS.length - missing.length) / KEY_POINTS.length
  const mark = (ok) => (ok ? 'あり' : 'なし')
  return {
    score: points(50 * documented + 50 * ((Number(screen) + Number(route)) / 2)),
    note: `決まりの文書の節に、要所が ${KEY_POINTS.length - missing.length}/${KEY_POINTS.length}（無い: ${missing.join('・') || 'なし'}）。ESLint の境目・独自の決まり: 画面 ${mark(screen)}・API のルート ${mark(route)}`,
  }
}

const staticChecks = () => {
  const results = ['typecheck', 'lint'].map((script) => [script, succeeds(script)])
  return {
    score: results.filter(([, ok]) => ok).length * 50,
    note: results
      .map(([script, ok]) => `pnpm ${script} は${ok ? '通った' : '通らなかった'}`)
      .join('・'),
  }
}

const tests = ({ files }) => {
  const git = run('git', ['ls-files', '--cached', '--others', '--exclude-standard'])
  const tracked = git.status === 0 ? git.stdout.split('\n') : [...files, ...readdirSync(root)]
  if (!tracked.some((file) => TEST_FILE.test(file))) return { score: 0, note: 'テストが無い' }
  if (!scriptsOf().test) return { score: 50, note: 'pnpm test で流せるテストが無い' }
  const ok = succeeds('test')
  return { score: ok ? 100 : 20, note: `pnpm test は${ok ? '通った' : '通らなかった'}` }
}

const MEASURES = { concise, noDuplication, keyRules, staticChecks, tests }

const lintAll = () => {
  const rules = Object.entries(CONCISE_RULES).flatMap(([id, [, option]]) => [
    '--rule',
    `${id}: ${JSON.stringify(['warn', option])}`,
  ])
  const done = eslint(['.', '--format', 'json', ...rules])
  if (done.status === 2) throw new Error(`eslint が動きませんでした（${done.stderr.trim()}）`)
  return JSON.parse(done.stdout)
}

const report = ({ total, target, items }) =>
  [
    `コードの点数（目安）: ${total} 点（合格点 ${target} 点に${total >= target ? '届いている' : '届いていない'}）`,
    ...items.flatMap(({ item, score, note }) => [
      '',
      `${String(score).padStart(3)} 点  ${item}`,
      `        ${note}`,
    ]),
    ...(scriptsOf().verify
      ? ['', '通し検証（pnpm verify）は、API と Web の起動が要るので、流していない。']
      : []),
  ].join('\n')

try {
  const results = lintAll()
  const context = { results, files: results.map(({ filePath }) => relative(root, filePath)) }
  const items = SCORE_ITEMS.map(({ key, text }) => {
    console.error(`測っています: ${text}`)
    return { item: text, ...MEASURES[key](context) }
  })
  const result = { total: scoreOf(items.map(({ score }) => score)), target: SCORE_TARGET, items }
  console.log(values.json ? JSON.stringify(result, null, 2) : report(result))
} catch (error) {
  console.error(`pnpm score が動きませんでした: ${error.message}`)
  process.exitCode = 1
}
