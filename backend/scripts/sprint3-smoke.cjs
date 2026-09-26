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
  console.log('Sprint 3 smoke test against', API)

  const health = await request('/health')
  console.log('✓ Health:', health.status)

  const auth = await request('/auth/dev-admin-token', {
    method: 'POST',
    body: JSON.stringify({}),
  })
  const headers = { Authorization: `Bearer ${auth.token}` }
  console.log('✓ Development admin JWT issued for', auth.admin.email)

  const productData = await request('/products')
  if (!productData.products?.length) throw new Error('No products available. Run npm run db:seed.')
  const product = productData.products[0]
  console.log('✓ Product API returned', productData.products.length, 'products')

  const quoteData = await request('/quotes', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Sprint 3 Smoke Test',
      contact: 'smoke.test@example.com',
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

  const converted = await request(`/admin/quotes/${quoteId}/convert`, {
    method: 'POST',
    headers,
    body: JSON.stringify({}),
  })
  const orderId = converted.order.order_id
  console.log('✓ Quote converted to order:', orderId)

  const tracking = await request(`/orders/${orderId}/status`)
  if (tracking.status !== 'Pending') throw new Error(`Expected Pending, received ${tracking.status}`)
  console.log('✓ Order tracking:', tracking.status)

  const inventory = await request('/admin/inventory', { headers })
  const inventoryProduct = inventory.products[0]
  await request(`/admin/inventory/${inventoryProduct.product_id}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({
      stock_quantity: Number(inventoryProduct.stock_quantity),
      reason: 'Sprint 3 smoke test audit entry',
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

  console.log('\nSPRINT 3 SMOKE TEST PASSED')
}

run().catch((error) => {
  console.error('\nSPRINT 3 SMOKE TEST FAILED')
  console.error(error.message)
  process.exitCode = 1
})
