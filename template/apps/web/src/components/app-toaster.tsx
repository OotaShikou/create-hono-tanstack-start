import { Toaster } from '@/components/ui/sonner'
import { useNarrowScreen } from '@/lib/media'

export function AppToaster() {
  const narrow = useNarrowScreen()
  return <Toaster position={narrow ? 'top-center' : 'bottom-right'} visibleToasts={1} offset={16} />
}
