import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'

export function useDisclosure() {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const hide = () => {
    flushSync(() => setOpen(false))
    trigger.current?.focus()
  }
  return [{ open, show: () => setOpen(true), hide }, trigger] as const
}
