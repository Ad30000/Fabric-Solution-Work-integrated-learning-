// src/lib/usePageTitle.js
// Sets the browser tab / search result title for each page.
import { useEffect } from 'react'
import { BUSINESS } from './siteConfig'

export const DEFAULT_TITLE = `${BUSINESS.name} | Upholstery Supplies in Durban`

export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ${BUSINESS.name}` : DEFAULT_TITLE
  }, [title])
}

// References (Sprint 4 updates)
//
// Title: useEffect – React
// Author: Meta Platforms, Inc.
// Date: (N/A)
// Version: React 19.2.7
// Availability: https://react.dev/reference/react/useEffect
