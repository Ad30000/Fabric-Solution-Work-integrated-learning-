// src/components/ScrollToTop.jsx
// Single-page apps keep the old scroll position when the route changes, so
// clicking a footer link opened the next page half-way down. This resets it.
// In-page anchors (#section) are left alone.
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

export default function ScrollToTop() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
  }, [pathname, hash])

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
