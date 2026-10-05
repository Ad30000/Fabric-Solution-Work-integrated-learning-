// Vite, (N/A)
const API_BASE_URL =
  import.meta.env.VITE_API_URL || '/api'

// Render's free plan puts the API to sleep after 15 idle minutes and it
// takes up to ~50 seconds to wake, so a 10-second limit made the first
// visitor's catalogue fail. Allow a full minute before giving up.
const REQUEST_TIMEOUT_MS = 60000

async function request(url, options = {}) {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    const response = await fetch(url, {
      ...options,
      credentials: 'include',
      signal: controller.signal,
    })

    if (!response.ok) {
      throw new Error(`Request failed (${response.status})`)
    }

    return response.json()
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('The server is taking too long to respond. Please refresh the page to try again.')
    }
    throw error
  } finally {
    window.clearTimeout(timeout)
  }
}

export async function getProducts(params = {}) {
  const searchParams = new URLSearchParams()

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, value)
    }
  })

  const query = searchParams.toString()

  const url = `${API_BASE_URL}/products${query ? `?${query}` : ''}`

  return request(url)
}

export async function getProduct(id) {
  return request(`${API_BASE_URL}/products/${id}`)
}

// Title: Env Variables and Modes
// Author: Vite
// Date: (N/A)
// Version: 1
// Availability: https://vite.dev/guide/

// References (Sprint 4 updates)
//
// Title: Using the Fetch API - Web APIs | MDN
// Author: MDN contributors
// Date: (N/A)
// Version: (N/A)
// Availability: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch
