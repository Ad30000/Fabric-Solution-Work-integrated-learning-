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

// References (Sprint 4 updates)
//
// Title: useLocation | React Router
// Author: React Router (Remix)
// Date: (N/A)
// Version: react-router-dom 7.18.4
// Availability: https://reactrouter.com/api/hooks/useLocation
//
// Title: useEffect – React
// Author: Meta Platforms, Inc.
// Date: (N/A)
// Version: React 19.2.7
// Availability: https://react.dev/reference/react/useEffect
//
// Title: Measure single-page applications
// Author: Google
// Date: (N/A)
// Version: Google Analytics 4 (gtag.js)
// Availability: https://developers.google.com/analytics/devguides/collection/ga4/single-page-applications
