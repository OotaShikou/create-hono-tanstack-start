import { useMutation } from '@tanstack/react-query'
import { signOut, type AuthClient } from './signInActions'

export function useSignOut(client: AuthClient) {
  const { mutate, isPending, data } = useMutation({ mutationFn: () => signOut(client) })
  return { signOut: mutate, pending: isPending, error: data ?? null }
}
