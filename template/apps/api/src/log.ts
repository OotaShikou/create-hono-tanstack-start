const detailsOf = (error: unknown) => {
  if (error === undefined) return []
  const cause = error instanceof Error && error.cause instanceof Error ? error.cause.message : ''
  return [error instanceof Error ? error.name : typeof error, cause]
}

export const logFailure = (label: string, error?: unknown) => {
  console.error(label, ...detailsOf(error))
}
