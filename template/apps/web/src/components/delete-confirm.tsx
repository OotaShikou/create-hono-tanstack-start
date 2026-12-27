import type { ComponentProps } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmBox } from '@/components/confirm-box'

export function DeleteConfirm(
  props: Omit<ComponentProps<typeof ConfirmBox>, 'confirmLabel' | 'pendingLabel' | 'cancelLabel'>,
) {
  const { t } = useTranslation()
  return (
    <ConfirmBox
      confirmLabel={t('common.deleteYes')}
      pendingLabel={t('common.deleting')}
      cancelLabel={t('common.cancel')}
      {...props}
    />
  )
}
