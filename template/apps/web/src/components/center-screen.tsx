import type { ReactNode } from 'react'
import { Loader2Icon } from 'lucide-react'

export function CenterScreen({ children, testId }: { children: ReactNode; testId?: string }) {
  return (
    <main
      data-testid={testId}
      className="flex min-h-svh flex-col items-center justify-center gap-3 p-6 text-center"
    >
      {children}
    </main>
  )
}

export function Loading({ label }: { label: string }) {
  return (
    <span className="flex items-center gap-2 text-sm text-muted-foreground">
      <Loader2Icon className="size-4 animate-spin" />
      {label}
    </span>
  )
}

export function LoadingScreen({ label }: { label: string }) {
  return (
    <CenterScreen testId="loading-screen">
      <Loading label={label} />
    </CenterScreen>
  )
}
