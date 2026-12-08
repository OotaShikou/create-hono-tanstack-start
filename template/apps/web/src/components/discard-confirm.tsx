import { useTranslation } from 'react-i18next'
import { ConfirmBox } from '@/components/confirm-box'

export function DiscardConfirm({
  testId,
  onDiscard,
  onKeep,
  returnFocus,
}: {
  testId: string
  onDiscard: () => void
  onKeep: () => void
  returnFocus: () => void
}) {
  const { t } = useTranslation()
  const discard = t('common.discard.yes')
  return (
    <ConfirmBox
      testId={testId}
      message={t('common.discard.message')}
      confirmLabel={discard}
      pendingLabel={discard}
      cancelLabel={t('common.discard.no')}
      pending={false}
      onConfirm={(done) => {
        onDiscard()
        done()
      }}
      onCancel={() => {
        onKeep()
        returnFocus()
      }}
    />
  )
}
