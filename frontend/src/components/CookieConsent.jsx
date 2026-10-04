// src/components/CookieConsent.jsx
// POPIA cookie banner - only shown when analytics is configured and the
// visitor has not chosen yet (or reopened it via "Cookie settings").
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CONSENT_EVENT,
  analyticsConfigured,
  getConsent,
  setConsent,
} from '../lib/analytics'

export default function CookieConsent() {
  const [open, setOpen] = useState(
    () => analyticsConfigured() && !getConsent()
  )

  useEffect(() => {
    const onChange = (event) => setOpen(analyticsConfigured() && !event.detail)
    window.addEventListener(CONSENT_EVENT, onChange)
    return () => window.removeEventListener(CONSENT_EVENT, onChange)
  }, [])

  // Reserve space at the bottom of the page while the banner is open, so it
  // never covers the footer (incl. the Privacy Policy and Terms links)
  const bannerRef = useRef(null)
  useEffect(() => {
    if (!open || !bannerRef.current) return undefined
    const applyPadding = () => {
      document.body.style.paddingBottom = `${bannerRef.current?.offsetHeight || 0}px`
    }
    applyPadding()
    window.addEventListener('resize', applyPadding)
    return () => {
      window.removeEventListener('resize', applyPadding)
      document.body.style.paddingBottom = ''
    }
  }, [open])

  if (!open) return null

  return (
    <div
      ref={bannerRef}
      role="dialog"
      aria-live="polite"
      aria-label="Cookie consent"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-gray-200 bg-white px-4 py-4 shadow-[0_-4px_16px_rgba(0,0,0,0.08)]"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <p className="text-sm text-gray-700">
          We use essential storage to run the site (your cart and login). With
          your permission we&apos;d also use Google Analytics cookies to
          understand how the site is used. See our{' '}
          <Link to="/privacy" className="font-medium text-red-600 underline">
            Privacy Policy
          </Link>
          .
        </p>
        <div className="flex shrink-0 gap-3">
          <button
            type="button"
            onClick={() => setConsent('denied')}
            className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={() => setConsent('granted')}
            className="rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
          >
            Accept analytics
          </button>
        </div>
      </div>
    </div>
  )
}
