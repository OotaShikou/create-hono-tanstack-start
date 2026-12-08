import { APP_TITLE } from '@/lib/app-title'

const MARK_COLOR = '#171717'

const INITIAL = [...APP_TITLE][0]?.toUpperCase() ?? ''

const MARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="${MARK_COLOR}"/><text x="16" y="23" text-anchor="middle" font-family="system-ui,sans-serif" font-size="20" font-weight="700" fill="#fff">${INITIAL}</text></svg>`

export const APP_MARK_HREF = `data:image/svg+xml,${encodeURIComponent(MARK_SVG)}`
