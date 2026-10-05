// src/lib/api.js
// Same convention as src/api/client.js: VITE_API_URL already includes /api
// (e.g. https://kzn-fasteners-api.onrender.com/api). Without it the site uses
// "/api", which the Render rewrite (production) or the Vite proxy (local dev)
// forwards to the backend. This used to be hard-coded to localhost:4000, so
// checkout only ever worked on a developer's own laptop.
const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')

// Callers pass paths like "/api/orders"; drop the "/api" because the base has it
export function apiUrl(path) {
  const clean = path.startsWith('/api/') ? path.slice(4) : path
  return `${API_BASE_URL}${clean.startsWith('/') ? '' : '/'}${clean}`
}

export async function apiFetch(path, options = {}) {
  let response
  try {
    response = await fetch(apiUrl(path), {
      ...options,
      credentials: 'include', // Send/receive cookies (for admin auth)
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    })
  } catch {
    throw new Error(
      'We could not reach our server. Please check your connection and try again.'
    )
  }

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.message || `Request failed: ${response.status}`)
  }

  return data
}

// References (Sprint 4 updates)
//
// Title: Using the Fetch API - Web APIs | MDN
// Author: MDN contributors
// Date: (N/A)
// Version: (N/A)
// Availability: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch
