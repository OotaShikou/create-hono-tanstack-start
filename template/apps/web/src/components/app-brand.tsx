import { APP_MARK_HREF } from '@/lib/app-mark'
import { APP_TITLE } from '@/lib/app-title'
import { cn } from '@/lib/utils'

export function AppBrand({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-sm font-semibold', className)}>
      <img src={APP_MARK_HREF} alt="" width={24} height={24} className="size-6 shrink-0" />
      <span className="truncate">{APP_TITLE}</span>
    </span>
  )
}
