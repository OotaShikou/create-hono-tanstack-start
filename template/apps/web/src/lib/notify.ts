import { toast, type ExternalToast } from 'sonner'

const show =
  (kind: 'success' | 'warning' | 'error') => (message: string, options?: ExternalToast) => {
    toast.dismiss()
    return toast[kind](message, options)
  }

export const notify = {
  success: show('success'),
  warning: show('warning'),
  error: show('error'),
}
