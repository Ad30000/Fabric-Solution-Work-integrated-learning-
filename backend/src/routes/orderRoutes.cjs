const express = require('express')
const { createOrder } = require('../controllers/orderController.cjs')
const { yocoWebhook } = require('../controllers/webhookController.cjs')

const router = express.Router()

// Regular JSON route
router.post('/orders', express.json(), createOrder)

// Webhook: RAW body required for HMAC verification
router.post(
  '/webhooks/yoco',
  express.raw({ type: 'application/json' }),
  yocoWebhook
)

module.exports = router