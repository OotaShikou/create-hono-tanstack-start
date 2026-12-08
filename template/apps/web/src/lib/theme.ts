const followSystemTheme = () => {
  const media = matchMedia('(prefers-color-scheme: dark)')
  const paint = () => document.documentElement.classList.toggle('dark', media.matches)
  paint()
  media.addEventListener('change', paint)
}

export const THEME_BOOTSTRAP = `(${followSystemTheme.toString()})()`
