import { useEffect } from 'react'
import { titleOf } from '@/lib/app-title'

export function useDocumentTitle(name: string) {
  useEffect(() => {
    document.title = titleOf(name)
  }, [name])
}
