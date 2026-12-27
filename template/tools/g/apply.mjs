import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { ROOT } from './code.mjs'

const SOURCE = /\.(tsx?|mjs)$/

const at = (path) => join(ROOT, path)

const currentOf = (path, results) => {
  if (results.has(path)) return results.get(path)
  return existsSync(at(path)) ? readFileSync(at(path), 'utf8') : null
}

const insertedAfterLast = (text, { after, text: added }) => {
  const last = [...text.matchAll(after)].at(-1)
  if (last === undefined) return null
  const end = last.index + last[0].length
  return `${text.slice(0, end)}${added}${text.slice(end)}`
}

const decide = ({ files, edits }) => {
  const results = new Map()
  const problems = []
  for (const { path, text } of files) {
    if (existsSync(at(path))) problems.push(`${path} は、すでにあります`)
    else results.set(path, text)
  }
  for (const edit of edits) {
    const current = currentOf(edit.path, results)
    const next = current === null ? null : insertedAfterLast(current, edit)
    if (next === null)
      problems.push(
        `${edit.path} に、足す場所（${edit.find}）が見つかりません。手で足すなら、${edit.find} の最後の次に、次を足します:\n${edit.text}`,
      )
    else results.set(edit.path, next)
  }
  return { results, problems }
}

const write = (results) => {
  for (const [path, text] of results) {
    mkdirSync(dirname(at(path)), { recursive: true })
    writeFileSync(at(path), text)
  }
}

const pnpm = (args) => spawnSync('pnpm', args, { cwd: ROOT, stdio: 'inherit' }).status === 0

const tidy = (paths, scripts) => {
  const sources = paths.filter((path) => SOURCE.test(path))
  const steps = [
    ['exec', 'eslint', '--fix', '--no-warn-ignored', ...sources],
    ['exec', 'prettier', '--write', ...sources],
    ...scripts.map((script) => [script]),
  ]
  const failed = []
  for (const args of steps) if (!pnpm(args)) failed.push(args)
  return failed
}

const listed = (title, lines) => (lines.length > 0 ? [title, ...lines.map((l) => `  ${l}`)] : [])

export const apply = ({ files, edits, scripts, next }) => {
  const { results, problems } = decide({ files, edits })
  if (problems.length > 0) {
    console.error(['何も書かずに止まりました', ...problems].join('\n'))
    return 1
  }
  write(results)
  const failed = tidy([...results.keys()], scripts)
  console.log(
    [
      ...listed(
        '作りました:',
        files.map(({ path }) => path),
      ),
      ...listed('足しました:', [...new Set(edits.map(({ path }) => path))]),
      ...listed(
        'うまくいかなかったもの（ファイルは書いてあります。直してから、もう一度流してください）:',
        failed.map((args) => `pnpm ${args.join(' ')}`),
      ),
      '',
      ...next,
    ].join('\n'),
  )
  return failed.length > 0 ? 1 : 0
}
