import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { WEB_PORT } from '../../apps/api/src/limits.ts'
import { apiEdits, apiFiles } from './api.mjs'
import { ROOT } from './code.mjs'
import { e2eEdits, e2eFiles } from './e2e.mjs'
import { parse } from './names.mjs'
import { rpcEdits, rpcFiles } from './rpc.mjs'
import { webFiles } from './web.mjs'
import { wordEdits, wordFiles } from './words.mjs'

const usage = `  crud   一覧・足す・直す・消す を、表から画面と E2E まで、見本のメモと同じ形で作ります
         pnpm g crud <名前> <項目>:<型> … [--plural <複数形>]
         例: pnpm g crud post title:string body:text done:boolean count:integer
         名前: 単数形の英語で、小文字ではじまる camelCase（post・blogPost）
         型: string（1 行の文字）・text（長い文字）・integer（整数）・boolean（はい・いいえ）。項目は、全部、必須です
         複数形: 規則（s・ies・es）に合わないときは、--plural で渡します`

const OWN_LOGIN = join('apps', 'api', 'src', 'auth.ts')

const NO_OWN_LOGIN =
  '自前のログインを持つアプリにだけ使えます（--platform で作ったアプリは、ログインがプラットフォームにあるので、使えません）'

const plan = (args) => {
  if (!existsSync(join(ROOT, OWN_LOGIN))) return { problem: NO_OWN_LOGIN }
  const { problem, model } = parse(args)
  if (problem) return { problem }
  const { many } = model
  return {
    files: [
      ...apiFiles(model),
      ...rpcFiles(model),
      ...wordFiles(model),
      ...webFiles(model),
      ...e2eFiles(model),
    ],
    edits: [...apiEdits(model), ...rpcEdits(model), ...wordEdits(model), ...e2eEdits(model)],
    scripts: ['db:generate', 'routes'],
    next: [
      '次にすること:',
      `  1. pnpm dev を動かして、http://localhost:${WEB_PORT}/${many.kebab} を開きます`,
      `  2. 画面の文言は、名前と項目の名前をそのまま使った仮の文です。packages/i18n/src/locales/ja/${many.name}.ts と en/${many.name}.ts を直します`,
      '  3. ヘッダーのナビには足していません。リンクが要るときは、apps/web/src/components/app-header.tsx に足します',
      '  4. スマホ（apps/mobile）の画面は作っていません',
    ],
  }
}

export const crud = { usage, plan }
