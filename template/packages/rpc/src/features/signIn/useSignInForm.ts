import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { signInWithEmail, signUpWithEmail, type AuthClient } from './signInActions'

export function useSignInForm(client: AuthClient) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { mutate, isPending, data, reset } = useMutation({
    mutationFn: (start: () => Promise<Error | null>) => start(),
  })
  const canSubmit = !isPending && email !== '' && password !== ''
  const submit = (action: typeof signInWithEmail) => () => {
    if (canSubmit) mutate(() => action(client, email, password))
  }
  return {
    email,
    setEmail,
    password,
    setPassword,
    pending: isPending,
    error: data?.message ?? null,
    failure: data ?? null,
    reset,
    canSubmit,
    run: mutate,
    signIn: submit(signInWithEmail),
    signUp: submit(signUpWithEmail),
  }
}
