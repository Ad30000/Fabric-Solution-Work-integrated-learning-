// src/components/SlowLoadingNotice.jsx
// Shown while data is still loading after a few seconds - on Render's free
// plan the first request after a quiet period wakes the API (up to ~1 min).
import { useEffect, useState } from 'react'

export default function SlowLoadingNotice({ delayMs = 5000 }) {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setShow(true), delayMs)
    return () => window.clearTimeout(timer)
  }, [delayMs])

  if (!show) return null

  return (
    <p role="status" className="mb-6 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
      Still loading… the first visit can take up to a minute while our server
      wakes up. Thanks for your patience.
    </p>
  )
}

// References (Sprint 4 updates)
//
// Title: useState – React
// Author: Meta Platforms, Inc.
// Date: (N/A)
// Version: React 19.2.7
// Availability: https://react.dev/reference/react/useState
//
// Title: useEffect – React
// Author: Meta Platforms, Inc.
// Date: (N/A)
// Version: React 19.2.7
// Availability: https://react.dev/reference/react/useEffect
