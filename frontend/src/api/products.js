// Vite, (N/A)
const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:4000/api'

async function request(url, options = {}) {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 10000)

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
      throw new Error('The request timed out. Please try again.')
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