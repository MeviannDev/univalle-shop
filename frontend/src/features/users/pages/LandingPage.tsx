import { AccessNotice } from '../components/landing/AccessNotice'
import { LandingFooter } from '../components/landing/LandingFooter'
import { LandingHeader } from '../components/landing/LandingHeader'
import { LandingHero } from '../components/landing/LandingHero'
import {
  AudienceSection,
  CatalogSection,
  HowItWorksSection,
  WhatIsSection,
} from '../components/landing/LandingSections'

export function LandingPage() {
  return (
    <>
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <LandingHeader />
      <main id="contenido">
        <LandingHero />
        <AccessNotice />
        <WhatIsSection />
        <AudienceSection />
        <HowItWorksSection />
        <CatalogSection />
      </main>
      <LandingFooter />
    </>
  )
}
