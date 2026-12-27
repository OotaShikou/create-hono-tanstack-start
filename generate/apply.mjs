import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const SOURCE = /\.(tsx?|mjs)$/

const currentOf = (path, results, root) => {
  if (results.has(path)) return results.get(path)
  const file = join(root, path)
  return existsSync(file) ? readFileSync(file, 'utf8') : null
}

const changed = (text, { after, over, text: added }) => {
  if (over !== undefined) return text.replace(over, added)
  const last = [...text.matchAll(after)].at(-1)
  if (last === undefined) return null
  const end = last.index + last[0].length
  return `${text.slice(0, end)}${added}${text.slice(end)}`
}

const decide = ({ files, edits }, { root, say }) => {
  const results = new Map()
  const problems = []
  for (const { path, text } of files) {
    if (existsSync(join(root, path))) problems.push(say('genExists', { path }))
    else results.set(path, text)
  }
  if (problems.length > 0) problems.push(say('genExistsHint'))
  for (const edit of edits) {
    const current = currentOf(edit.path, results, root)
    const next = current === null ? null : changed(current, edit)
    if (next === null) problems.push(say('genNoPlace', edit))
    else results.set(edit.path, next)
  }
  return { results, problems }
}

const write = (results, root) => {
  for (const [path, text] of results) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
}

const run = (args, root) => {
  const quiet = args[0] === 'routes'
  const done = spawnSync('pnpm', args, {
    cwd: root,
    stdio: quiet ? 'pipe' : 'inherit',
    encoding: 'utf8',
  })
  if (quiet && done.status !== 0) process.stderr.write(`${done.stdout}${done.stderr}`)
  return done.status === 0
}

const tidy = (paths, scripts, root) => {
  const sources = paths.filter((path) => SOURCE.test(path))
  const steps = [
    ...(sources.length > 0
      ? [
          ['exec', 'eslint', '--fix', '--no-warn-ignored', ...sources],
          ['exec', 'prettier', '--write', ...sources],
        ]
      : []),
    ...scripts.map((script) => [script]),
  ]
  const failed = []
  for (const args of steps) if (!run(args, root)) failed.push(args)
  return failed
}

const listed = (title, lines) => (lines.length > 0 ? [title, ...lines.map((l) => `  ${l}`)] : [])

export const apply = ({ files, edits, scripts, next }, { root, say }) => {
  const { results, problems } = decide({ files, edits }, { root, say })
  if (problems.length > 0) {
    console.error([say('genStopped'), ...problems].join('\n'))
    return 1
  }
  write(results, root)
  const failed = tidy([...results.keys()], scripts, root)
  console.log(
    [
      ...listed(
        say('genCreated'),
        files.map(({ path }) => path),
      ),
      ...listed(say('genChanged'), [...new Set(edits.map(({ path }) => path))]),
      ...listed(
        say('genFailed'),
        failed.map((args) => `pnpm ${args.join(' ')}`),
      ),
      '',
      ...next,
    ].join('\n'),
  )
  return failed.length > 0 ? 1 : 0
}
