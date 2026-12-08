export const NOTE_BODY_MAX = 500

export const NOTE_ERRORS = {
  empty: 'NOTE_BODY_EMPTY',
  tooLong: 'NOTE_BODY_TOO_LONG',
  limit: 'NOTE_LIMIT_REACHED',
} as const

export const PLANS = ['free', 'light', 'standard'] as const

export const NOTE_LIMITS = { free: 3, light: 10, standard: 20 } as const satisfies Record<
  (typeof PLANS)[number],
  number
>

export const WEB_PORT = 3000

export const API_PORT = 8787

export const CLOUDFLARE_PREVIEW_PORT = WEB_PORT + 5790

export const PLATFORM_WEB_PORT = 3200

export const PLATFORM_API_PORT = 8987

export const PLATFORM_WEB_WORKER = 'my-platform-web'

export const PLATFORM_APP_ID = 'my-app'

export const PLATFORM_TIMEOUT_MS = 5_000

export const PLANS_CACHE_MS = 5 * 60_000

export const PLANS_RETRY_MS = 60_000

export const PLANS_TIMEOUT_MS = 2_000

export const DELETED_USERS_PAGE = 500

export const DELETED_USERS_REWIND_MS = 10 * 60_000

export const DELETED_USERS_CHUNK = 90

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
