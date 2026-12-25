import { toast, type ExternalToast } from 'sonner'

const show = (kind: 'success' | 'error') => (message: string, options?: ExternalToast) => {
  toast.dismiss()
  return toast[kind](message, options)
}

export const notify = {
  success: show('success'),
  error: show('error'),
}
