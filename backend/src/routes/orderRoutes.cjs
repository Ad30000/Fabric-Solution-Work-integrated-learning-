const express = require('express')
const { createOrder, getOrderStatus } = require('../controllers/orderController.cjs')
const { yocoWebhook } = require('../controllers/webhookController.cjs')

const router = express.Router()

// Regular JSON route
router.post('/orders', createOrder)

// Sprint 3: public order tracking
router.get('/orders/:id/status', getOrderStatus)

// Webhook: RAW body required for HMAC verification
router.post(
  '/webhooks/yoco',
  express.raw({ type: 'application/json' }),
  yocoWebhook
)

module.exports = router