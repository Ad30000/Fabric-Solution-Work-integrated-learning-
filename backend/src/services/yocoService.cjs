// Yoco Checkout API (https://developer.yoco.com) - works with sk_test_ and sk_live_ keys
const YOCO_API = 'https://payments.yoco.com/api/checkouts'

// The website address customers return to after paying (no trailing slash)
function siteUrl() {
  const url =
    process.env.FRONTEND_URL ||
    (process.env.CORS_ORIGINS || '').split(',')[0] ||
    'http://localhost:5173'
  return url.trim().replace(/\/$/, '')
}

async function createCheckout({ amountInCents, orderId }) {
  const secretKey = (process.env.YOCO_SECRET_KEY || '').trim()
  if (!secretKey) {
    const error = new Error('Online payments are not set up yet. Please contact us to place your order.')
    error.status = 503
    error.expose = true
    console.error('YOCO_SECRET_KEY is not set - cannot create a Yoco checkout')
    throw error
  }

  const base = siteUrl()
  const response = await fetch(YOCO_API, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/json',
      // Retrying the same order never creates a second Yoco checkout
      'Idempotency-Key': `kzn-order-${orderId}`,
    },
    body: JSON.stringify({
      amount: amountInCents, // in cents (ZAR); Yoco's minimum is R2.00
      currency: 'ZAR',
      cancelUrl: `${base}/checkout?status=cancelled`,
      successUrl: `${base}/checkout/success?order=${orderId}`,
      failureUrl: `${base}/checkout?status=failed`,
      metadata: { orderId: String(orderId) },
    }),
  })

  if (!response.ok) {
    const details = await response.text().catch(() => '')
    // Full details go to the Render logs; the customer gets a friendly message
    console.error(`Yoco checkout failed (${response.status}) for order ${orderId}: ${details}`)
    const error = new Error('We could not start the payment. Please try again in a moment.')
    error.status = 502
    error.expose = true
    throw error
  }

  const data = await response.json()

  return {
    checkoutId: data.id,
    redirectUrl: data.redirectUrl,
  }
}

module.exports = { createCheckout, siteUrl }

// References (Sprint 4 updates)
//
// Title: Accepting a payment
// Author: Yoco
// Date: (N/A)
// Version: Yoco Checkout API
// Availability: https://developer.yoco.com/guides/online-payments
//
// Title: Using the Fetch API - Web APIs | MDN
// Author: MDN contributors
// Date: (N/A)
// Version: (N/A)
// Availability: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch
