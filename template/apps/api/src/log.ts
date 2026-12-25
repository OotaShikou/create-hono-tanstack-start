const messageOf = ({ cause, message }: Error) => {
  if (cause === undefined) return message
  return cause instanceof Error ? cause.message : ''
}

const detailsOf = (error: unknown) => {
  if (error === undefined) return []
  return error instanceof Error ? [error.name, messageOf(error)] : [typeof error]
}

export const logFailure = (label: string, error?: unknown) => {
  console.error(label, ...detailsOf(error))
}
