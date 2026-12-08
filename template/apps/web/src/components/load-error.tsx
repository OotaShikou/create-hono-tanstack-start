import { useTranslation } from 'react-i18next'
import { ErrorText } from '@/components/error-text'
import { Button } from '@/components/ui/button'

export function LoadError({
  error,
  onRetry,
  testId,
}: {
  error: string
  onRetry: () => unknown
  testId: string
}) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col items-center gap-3" data-testid={testId}>
      <ErrorText className="justify-center text-center">{error}</ErrorText>
      <Button variant="outline" size="sm" onClick={() => onRetry()} data-testid={`${testId}-retry`}>
        {t('common.retry')}
      </Button>
    </div>
  )
}
