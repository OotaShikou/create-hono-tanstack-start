import { useRef } from 'react'

export function useOnce() {
  const running = useRef(false)
  return (start: (done: () => void) => void) => {
    if (running.current) return
    running.current = true
    start(() => {
      running.current = false
    })
  }
}
