const express = require('express')
const { createOrder, trackOrder } = require('../controllers/orderController.cjs')
const { orderTrackingRateLimiter } = require('../middleware/loginRateLimiter.cjs')
const { yocoWebhook } = require('../controllers/webhookController.cjs')

const router = express.Router()

// Regular JSON route
router.post('/orders', createOrder)

// Public order tracking - order number + the customer's email (POST so the
// email never appears in URLs, browser history or server logs)
router.post('/orders/track', orderTrackingRateLimiter, trackOrder)

// Webhook: RAW body required for HMAC verification
router.post(
  '/webhooks/yoco',
  express.raw({ type: 'application/json' }),
  yocoWebhook
)

module.exports = router