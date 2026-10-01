// Uses Yoco Checkout API v2 (sandbox + live compatible)
const YOCO_SECRET_KEY = process.env.YOCO_SECRET_KEY // sk_test_... or sk_live_...
const YOCO_API = 'https://payments.yoco.com/api/checkouts'

async function createCheckout({ amountInCents, orderId, customer }) {
  const response = await fetch(YOCO_API, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${YOCO_SECRET_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: amountInCents,           // ← in cents (ZAR)
      currency: 'ZAR',
      cancelUrl: `${process.env.FRONTEND_URL}/checkout?status=cancelled`,
      successUrl: `${process.env.FRONTEND_URL}/checkout/success?order=${orderId}`,
      failureUrl: `${process.env.FRONTEND_URL}/checkout?status=failed`,
      metadata: {
        orderId: String(orderId),
      },
      // Optional: prefill customer info
      ...(customer && {
        customer: {
          name: customer.fullName,
          email: customer.email,
          phone: customer.phone,
        },
      }),
    }),
  })

  if (!response.ok) {
    const err = await response.json().catch(() => ({}))
    throw new Error(`Yoco error: ${err.message || response.statusText}`)
  }

  const data = await response.json()

  return {
    checkoutId: data.id,
    redirectUrl: data.redirectUrl,
  }
}

module.exports = { createCheckout }