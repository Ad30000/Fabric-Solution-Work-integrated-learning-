// Vite, (N/A)
const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:4000/api'

export async function getProducts(params = {}) {
  const searchParams = new URLSearchParams()

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, value)
    }
  })

  const query = searchParams.toString()

  const url = `${API_BASE_URL}/products${query ? `?${query}` : ''}`

  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(`Failed to fetch products (${response.status})`)
  }

  return response.json()
}

export async function getProduct(id) {
  const response = await fetch(`${API_BASE_URL}/products/${id}`)

  if (!response.ok) {
    throw new Error(`Failed to fetch product (${response.status})`)
  }

  return response.json()
}

// Title: Env Variables and Modes
// Author: Vite
// Date: (N/A)
// Version: 1
// Availability: https://vite.dev/guide/