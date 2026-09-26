const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(data.message || `Request failed (${response.status})`)
    error.status = response.status
    error.data = data
    throw error
  }
  return data
}

export function apiGet(path) {
  return request(path)
}

export function apiPost(path, body) {
  return request(path, { method: 'POST', body: JSON.stringify(body) })
}

export function getAdminToken() {
  return sessionStorage.getItem('kzn_admin_token') || ''
}

export function setAdminToken(token) {
  if (token) sessionStorage.setItem('kzn_admin_token', token)
  else sessionStorage.removeItem('kzn_admin_token')
}

export function adminRequest(path, options = {}) {
  const token = getAdminToken()
  return request(path, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  })
}

export { API_BASE }
