export const NOTE_BODY_MAX = 500

export const NOTE_ERRORS = { empty: 'NOTE_BODY_EMPTY', tooLong: 'NOTE_BODY_TOO_LONG' } as const

export const PASSWORD_MIN = 8

export const PASSWORD_MAX = 128

export const WEB_PORT = 3000

export const API_PORT = 8787

export const CLOUDFLARE_PREVIEW_PORT = WEB_PORT + 5790

export const SCORE_TARGET = 80

export const SCORE_ITEMS = [
  { key: 'concise', text: '簡潔である（要らないコードや、回りくどい書き方が無い）' },
  { key: 'noDuplication', text: 'コードの重複が無い' },
  {
    key: 'keyRules',
    text: '要所（API と画面のつなぎ方・データの読み書き・認証）に、どう書くかの決まりがはっきりあり、守られている（例: API は Hono RPC のフックにまとめ、画面はそれだけを使う）',
  },
  { key: 'staticChecks', text: '型の検査と lint が通る（実際に流して確かめる）' },
  { key: 'tests', text: 'テストがあり、通る（実際に流して確かめる）' },
]

export const scoreOf = (points: number[]) =>
  Math.round(points.reduce((sum, point) => sum + point, points[0] ?? 0) / (points.length + 1))
