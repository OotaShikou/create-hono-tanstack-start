import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { useStartUrls } from '@/lib/platform'

const START_BUTTON =
  'h-auto min-h-11 w-full px-5 py-2 text-center text-base whitespace-normal sm:w-auto'

export function StartButton({ testId }: { testId: string }) {
  const { t } = useTranslation()
  const { signUp } = useStartUrls()
  return (
    <Button asChild size="lg" className={START_BUTTON}>
      <a href={signUp} data-testid={testId}>
        {t('landing.start')}
      </a>
    </Button>
  )
}
