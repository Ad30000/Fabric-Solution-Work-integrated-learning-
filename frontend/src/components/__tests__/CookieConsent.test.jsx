import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

// Each test re-imports the modules so the GA ID env value is picked up fresh
async function setup(gaId) {
  vi.resetModules()
  vi.stubEnv('VITE_GA_MEASUREMENT_ID', gaId)
  const analytics = await import('../../lib/analytics')
  const { default: CookieConsent } = await import('../CookieConsent')
  const { default: AnalyticsTracker } = await import('../AnalyticsTracker')
  render(
    <MemoryRouter initialEntries={['/products']}>
      <AnalyticsTracker />
      <CookieConsent />
    </MemoryRouter>
  )
  return analytics
}

const gaScript = () => document.head.querySelector('script[data-kzn-analytics]')

describe('Cookie consent and Google Analytics (POPIA)', () => {
  beforeEach(() => {
    document.head.querySelectorAll('script[data-kzn-analytics]').forEach((s) => s.remove())
    delete window.gtag
    delete window.dataLayer
  })
  afterEach(() => vi.unstubAllEnvs())

  test('no banner and no tracking when no Measurement ID is configured', async () => {
    await setup('')
    expect(screen.queryByRole('dialog', { name: /cookie consent/i })).not.toBeInTheDocument()
    expect(gaScript()).toBeNull()
  })

  test('GA does not load until the visitor accepts', async () => {
    const user = userEvent.setup()
    await setup('G-TEST123')

    expect(screen.getByRole('dialog', { name: /cookie consent/i })).toBeInTheDocument()
    expect(gaScript()).toBeNull()

    await user.click(screen.getByRole('button', { name: /accept analytics/i }))

    expect(gaScript()?.src).toBe('https://www.googletagmanager.com/gtag/js?id=G-TEST123')
    expect(localStorage.getItem('kzn_cookie_consent')).toBe('granted')
    expect(screen.queryByRole('dialog', { name: /cookie consent/i })).not.toBeInTheDocument()
    // the current page is counted straight away
    const pageViews = window.dataLayer.filter((args) => args[0] === 'event' && args[1] === 'page_view')
    expect(pageViews.at(-1)[2].page_path).toBe('/products')
  })

  test('declining keeps GA off and remembers the choice', async () => {
    const user = userEvent.setup()
    await setup('G-TEST123')

    await user.click(screen.getByRole('button', { name: /decline/i }))

    expect(gaScript()).toBeNull()
    expect(localStorage.getItem('kzn_cookie_consent')).toBe('denied')
    expect(screen.queryByRole('dialog', { name: /cookie consent/i })).not.toBeInTheDocument()
  })

  test('"Cookie settings" re-opens the banner and admin pages are never tracked', async () => {
    localStorage.setItem('kzn_cookie_consent', 'granted')
    const analytics = await setup('G-TEST123')
    analytics.loadAnalytics()

    const before = window.dataLayer.length
    analytics.trackPageView('/admin/dashboard')
    expect(window.dataLayer.length).toBe(before)

    act(() => analytics.resetConsent())
    expect(screen.getByRole('dialog', { name: /cookie consent/i })).toBeInTheDocument()
    expect(localStorage.getItem('kzn_cookie_consent')).toBeNull()
  })
})

// References (Sprint 4 updates)
//
// Title: Vi | Vitest
// Author: Vitest contributors
// Date: (N/A)
// Version: vitest 5.0.3
// Availability: https://vitest.dev/api/vi.html
//
// Title: Introduction | Testing Library (user-event)
// Author: Testing Library
// Date: (N/A)
// Version: @testing-library/user-event 14.6.7
// Availability: https://testing-library.com/docs/user-event/intro
