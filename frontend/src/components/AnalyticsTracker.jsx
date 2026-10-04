// src/components/AnalyticsTracker.jsx
// Sends a GA4 page_view on every route change (only if consent was given).
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { CONSENT_EVENT, trackPageView } from '../lib/analytics'

export default function AnalyticsTracker() {
  const location = useLocation()
  const path = location.pathname + location.search

  useEffect(() => {
    trackPageView(path)
  }, [path])

  // Count the current page straight after the visitor accepts
  useEffect(() => {
    const onChange = (event) => {
      if (event.detail === 'granted') trackPageView(path)
    }
    window.addEventListener(CONSENT_EVENT, onChange)
    return () => window.removeEventListener(CONSENT_EVENT, onChange)
  }, [path])

  return null
}
