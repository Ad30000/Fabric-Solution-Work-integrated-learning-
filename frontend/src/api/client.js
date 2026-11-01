// src/api/client.js
// Sprint 3 API helpers (quotes, order tracking, admin quote/inventory/payment).
// Admin endpoints authenticate with the httpOnly `token` cookie set by
// /api/admin/login, so every request sends credentials.
const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new ApiError(
      data.message || `Request failed (${response.status})`,
      response.status
    )
  }

  return data
}

// Admin calls: bounce to the login page if the session cookie is missing/expired
async function adminRequest(path, options = {}) {
  try {
    return await request(path, options)
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      window.location.href = '/admin/login'
    }
    throw error
  }
}

const json = (body) => JSON.stringify(body)

export const api = {
  // Public
  createQuote: (payload) =>
    request('/quotes', { method: 'POST', body: json(payload) }),
  // Order number + email (POST so the email never ends up in a URL)
  trackOrder: (order, email) =>
    request('/orders/track', { method: 'POST', body: json({ order, email }) }),

  // Admin — quotes
  adminQuotes: () => adminRequest('/admin/quotes'),
  priceQuote: (id, adminPrice) =>
    adminRequest(`/admin/quotes/${id}/price`, {
      method: 'PATCH',
      body: json({ admin_price: adminPrice }),
    }),
  markQuoteSent: (id) =>
    adminRequest(`/admin/quotes/${id}/sent`, { method: 'PATCH', body: json({}) }),
  convertQuote: (id) =>
    adminRequest(`/admin/quotes/${id}/convert`, { method: 'POST', body: json({}) }),

  // Admin — inventory
  inventory: () => adminRequest('/admin/inventory'),
  // variantId: which colour to adjust (products with colours only)
  adjustInventory: (productId, stockQuantity, reason, variantId = null) =>
    adminRequest(`/admin/inventory/${productId}`, {
      method: 'PATCH',
      body: json({
        stock_quantity: stockQuantity,
        reason,
        ...(variantId ? { variant_id: variantId } : {}),
      }),
    }),
  inventoryAudit: (productId) =>
    adminRequest(`/admin/inventory/${productId}/audit`),

  // Admin — payments
  payments: () => adminRequest('/admin/payments/reconciliation'),

  // POPIA — data-subject requests
  createPrivacyRequest: (payload) =>
    request('/privacy/requests', { method: 'POST', body: json(payload) }),
  privacyRequests: (status) =>
    adminRequest(`/admin/privacy-requests${status ? `?status=${encodeURIComponent(status)}` : ''}`),
  updatePrivacyRequest: (id, status, adminNote) =>
    adminRequest(`/admin/privacy-requests/${id}`, {
      method: 'PATCH',
      body: json({ status, admin_note: adminNote }),
    }),
  exportPrivacyData: (id) => adminRequest(`/admin/privacy-requests/${id}/export`),
  erasePrivacyData: (id) =>
    adminRequest(`/admin/privacy-requests/${id}/erase`, { method: 'POST', body: json({}) }),
}

// References (Sprint 4 updates)
//
// Title: Using the Fetch API - Web APIs | MDN
// Author: MDN contributors
// Date: (N/A)
// Version: (N/A)
// Availability: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch
