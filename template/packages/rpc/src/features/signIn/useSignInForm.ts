import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'

export function useSignInForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { mutate, isPending, data, reset } = useMutation({
    mutationFn: (start: () => Promise<Error | null>) => start(),
  })
  return {
    email,
    setEmail,
    password,
    setPassword,
    pending: isPending,
    failure: data ?? null,
    reset,
    run: mutate,
  }
}
