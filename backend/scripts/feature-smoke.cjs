const API = process.env.API_URL || 'http://localhost:4000/api'

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(`${options.method || 'GET'} ${path} -> ${response.status}: ${data.message || 'Request failed'}`)
  }
  return data
}

async function run() {
  console.log('Feature smoke test against', API)

  const health = await request('/health')
  console.log('✓ Health:', health.status)

  // Log in exactly like the admin UI does and reuse the httpOnly cookie
  const loginResponse = await fetch(`${API}/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: process.env.ADMIN_EMAIL || 'admin.demo@kznfasteners.local',
      password: process.env.ADMIN_PASSWORD || 'admin123',
    }),
  })
  const login = await loginResponse.json().catch(() => ({}))
  if (!loginResponse.ok) throw new Error(`Admin login failed: ${login.message}`)
  const tokenCookie = (loginResponse.headers.getSetCookie?.() || [])
    .map((cookie) => cookie.split(';')[0])
    .find((cookie) => cookie.startsWith('token='))
  if (!tokenCookie) throw new Error('Admin login did not return a token cookie')
  const headers = { Cookie: tokenCookie }
  console.log('✓ Admin logged in as user', login.user.user_id)

  const productList = await request('/products')
  if (!productList.length) throw new Error('No products available. Run npm run db:seed.')
  const product = productList[0]
  console.log('✓ Product API returned', productList.length, 'products')

  const quoteData = await request('/quotes', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Feature Smoke Test',
      contact: '0711111111',
      email: 'smoke.test@example.com',
      phone: '0711111111',
      message: 'Automated local smoke test',
      submission_channel: 'Website',
      items: [{ product_id: product.product_id, quantity: 2 }],
    }),
  })
  const quoteId = quoteData.quote.quote_id
  console.log('✓ Quote created:', quoteId)

  await request(`/admin/quotes/${quoteId}/price`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ admin_price: 321.45 }),
  })
  console.log('✓ Quote priced')

  await request(`/admin/quotes/${quoteId}/sent`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({}),
  })
  console.log('✓ Quote marked as sent')

  const converted = await request(`/admin/quotes/${quoteId}/convert`, {
    method: 'POST',
    headers,
    body: JSON.stringify({}),
  })
  const orderId = converted.order.order_id
  console.log('✓ Quote converted to order:', orderId)

  const tracking = await request('/orders/track', {
    method: 'POST',
    body: JSON.stringify({ order: orderId, email: 'smoke.test@example.com' }),
  })
  if (tracking.status !== 'Pending') throw new Error(`Expected Pending, received ${tracking.status}`)
  console.log('✓ Order tracking:', tracking.status)

  const inventory = await request('/admin/inventory', { headers })
  const inventoryProduct = inventory.products[0]
  await request(`/admin/inventory/${inventoryProduct.product_id}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({
      stock_quantity: Number(inventoryProduct.stock_quantity),
      reason: 'Feature smoke test audit entry',
    }),
  })
  const audit = await request(`/admin/inventory/${inventoryProduct.product_id}/audit`, { headers })
  if (!audit.adjustments?.length) throw new Error('Inventory audit entry was not recorded')
  console.log('✓ Inventory adjustment audited')

  const reconciliation = await request('/admin/payments/reconciliation', { headers })
  if (!reconciliation.records.some((record) => record.mismatch)) {
    throw new Error('Expected at least one seeded payment mismatch')
  }
  console.log('✓ Payment mismatch detected')

  console.log('\nFEATURE SMOKE TEST PASSED')
}

run().catch((error) => {
  console.error('\nFEATURE SMOKE TEST FAILED')
  console.error(error.message)
  process.exitCode = 1
})

// References (Sprint 4 updates)
//
// Title: Using the Fetch API - Web APIs | MDN
// Author: MDN contributors
// Date: (N/A)
// Version: (N/A)
// Availability: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch
