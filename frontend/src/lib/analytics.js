// src/lib/analytics.js
// Google Analytics 4 with POPIA-friendly consent:
// - nothing loads unless VITE_GA_MEASUREMENT_ID is set AND the visitor
//   clicked "Accept" on the cookie banner
// - declining (or withdrawing consent later) disables GA and removes its cookies
// - admin pages are never tracked
export const CONSENT_KEY = 'kzn_cookie_consent' // 'granted' | 'denied'
export const CONSENT_EVENT = 'kzn:consent-change'

export const GA_ID = (import.meta.env.VITE_GA_MEASUREMENT_ID || '').trim()

let loaded = false

export function analyticsConfigured() {
  return /^G-[A-Z0-9]+$/i.test(GA_ID)
}

export function getConsent() {
  try {
    return localStorage.getItem(CONSENT_KEY)
  } catch {
    return null
  }
}

const isAdminPath = (path) => String(path || '').startsWith('/admin')

export function loadAnalytics() {
  if (loaded || !analyticsConfigured() || getConsent() !== 'granted') return false

  window[`ga-disable-${GA_ID}`] = false
  window.dataLayer = window.dataLayer || []
  // gtag must push the real `arguments` object, as in Google's snippet
  window.gtag = function gtag() {
    window.dataLayer.push(arguments)
  }
  window.gtag('js', new Date())
  // Page views are sent manually on route changes (single-page app)
  window.gtag('config', GA_ID, { send_page_view: false })

  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`
  script.dataset.kznAnalytics = 'true'
  document.head.appendChild(script)

  loaded = true
  return true
}

function removeGaCookies() {
  const host = window.location.hostname
  const domains = ['', host, `.${host}`]
  document.cookie
    .split(';')
    .map((c) => c.split('=')[0].trim())
    .filter((name) => name === '_ga' || name.startsWith('_ga_') || name === '_gid')
    .forEach((name) => {
      domains.forEach((domain) => {
        document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ''}`
      })
    })
}

export function setConsent(value) {
  try {
    localStorage.setItem(CONSENT_KEY, value)
  } catch {
    // storage blocked - the choice only lasts for this page view
  }
  if (value === 'granted') {
    loadAnalytics()
  } else {
    if (GA_ID) window[`ga-disable-${GA_ID}`] = true
    removeGaCookies()
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: value }))
}

// "Cookie settings" in the footer: forget the choice so the banner shows again
export function resetConsent() {
  try {
    localStorage.removeItem(CONSENT_KEY)
  } catch {
    // ignore
  }
  if (GA_ID) window[`ga-disable-${GA_ID}`] = true
  removeGaCookies()
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: null }))
}

export function trackPageView(path) {
  if (!loaded || !window.gtag || isAdminPath(path)) return
  window.gtag('event', 'page_view', {
    page_path: path,
    page_location: window.location.href,
    page_title: document.title,
  })
}

export function trackEvent(name, params = {}) {
  if (!loaded || !window.gtag || isAdminPath(window.location.pathname)) return
  window.gtag('event', name, params)
}

// Test helper
export function __resetAnalyticsForTests() {
  loaded = false
}

// References (Sprint 4 updates)
//
// Title: Set up consent mode on websites
// Author: Google
// Date: (N/A)
// Version: Google Analytics 4 (gtag.js)
// Availability: https://developers.google.com/tag-platform/security/guides/consent
//
// Title: Measure single-page applications
// Author: Google
// Date: (N/A)
// Version: Google Analytics 4 (gtag.js)
// Availability: https://developers.google.com/analytics/devguides/collection/ga4/single-page-applications
//
// Title: Manage privacy settings (Turn off Google Analytics)
// Author: Google
// Date: (N/A)
// Version: Google Analytics 4 (gtag.js)
// Availability: https://developers.google.com/tag-platform/security/guides/privacy
//
// Title: Recommended events
// Author: Google
// Date: (N/A)
// Version: Google Analytics 4
// Availability: https://developers.google.com/analytics/devguides/collection/ga4/reference/events
//
// Title: Window: localStorage property - Web APIs | MDN
// Author: MDN contributors
// Date: (N/A)
// Version: (N/A)
// Availability: https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage
