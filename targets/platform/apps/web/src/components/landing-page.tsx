import { LandingHeader } from '@/components/landing-frame'
import { LandingHero } from '@/components/landing-hero'
import { LandingPricing } from '@/components/landing-pricing'
import { LegalLinks } from '@/components/legal-links'
import { useRedirectWhenSignedIn } from '@/lib/signed-in-redirect'

export function LandingPage() {
  useRedirectWhenSignedIn()
  return (
    <div className="flex min-h-svh flex-col" data-testid="landing-page">
      <LandingHeader />
      <main className="flex-1">
        <LandingHero />
        <LandingPricing />
      </main>
      <footer className="border-t px-4 py-2 sm:px-6" data-testid="landing-footer">
        <LegalLinks testId="landing-legal" />
      </footer>
    </div>
  )
}
