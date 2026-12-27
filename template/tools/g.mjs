import process from 'node:process'
import { apply } from './g/apply.mjs'
import { crud } from './g/crud.mjs'

const GENERATORS = { crud }

const [name, ...args] = process.argv.slice(2)
const generator = GENERATORS[name]

if (generator === undefined) {
  console.log(
    [
      '使い方: pnpm g <作るもの> …',
      '',
      ...Object.values(GENERATORS).map(({ usage }) => usage),
    ].join('\n'),
  )
  process.exit(name === undefined ? 0 : 1)
}

const plan = generator.plan(args)

if (plan.problem === undefined) process.exit(apply(plan))

console.error(plan.problem)
process.exit(1)
