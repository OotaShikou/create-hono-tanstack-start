export const APP_TITLE = 'my-app'

export const titleOf = (name: string) => `${name} | ${APP_TITLE}`

export const titleMeta = (name: string) => ({ meta: [{ title: titleOf(name) }] })
