// src/controllers/webhookController.cjs
// Payment webhooks. The provider-specific parts (signature check, event
// format) live in the payment gateway STRATEGY (services/payments), so this
// controller only applies the result to the order.
const {
  Order,
  OrderStatusHistory,
  PaymentTransaction,
} = require('../models/index.cjs')
const { decrementStockForOrder } = require('../services/stockService.cjs')
const { transitionOrder, canTransition } = require('../services/orderStatus.cjs')
const { getPaymentGateway } = require('../services/payments/index.cjs')
const { verifyStandardWebhook, signWebhook } = require('../services/payments/YocoGateway.cjs')

// Kept for the existing tests and scripts: verifyWebhook(headers, body, secret)
const verifyWebhook = (headers, rawBody, secret, now) => verifyStandardWebhook(headers, rawBody, secret, now)

const OUTCOME_STATUS = { paid: 'Paid', failed: 'Failed' }

// Idempotent: providers retry webhooks, so only insert each payment id once.
// Never lets a logging problem break the webhook response.
async function recordPaymentTransaction(event, orderId) {
  const status = OUTCOME_STATUS[event.outcome]
  if (!status || !event.paymentId) return
  try {
    const existing = await PaymentTransaction.findOne({
      where: { yoco_payment_id: event.paymentId },
    })
    if (existing) return
    await PaymentTransaction.create({
      yoco_payment_id: event.paymentId,
      order_id: orderId,
      amount: event.amount.toFixed(2),
      status,
      gateway_created_at: event.createdAt || new Date(),
    })
  } catch (err) {
    console.error('Could not record payment transaction', event.paymentId, err.message)
  }
}

async function logStatus(orderId, status, note) {
  try {
    await OrderStatusHistory.create({ order_id: orderId, status, note })
  } catch (err) {
    console.error('Could not record order status history', orderId, err.message)
  }
}

async function findOrder(event) {
  let order = null
  if (event.orderId) order = await Order.findByPk(event.orderId)
  if (!order && event.checkoutId) {
    order = await Order.findOne({ where: { yoco_payment_id: event.checkoutId } })
  }
  return order
}

const yocoWebhook = async (req, res) => {
  try {
    const gateway = getPaymentGateway('yoco')
    const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : ''

    if (!req.headers['webhook-signature']) {
      return res.status(401).json({ message: 'Missing signature' })
    }
    if (!gateway.isWebhookConfigured) {
      console.error('YOCO_WEBHOOK_SECRET is not set - cannot verify Yoco webhooks')
      return res.status(500).json({ message: 'Webhook not configured' })
    }

    const rejection = gateway.verifyWebhook(req.headers, rawBody)
    if (rejection) {
      console.warn(`Rejected ${gateway.name} webhook: ${rejection}`)
      return res.status(401).json({ message: rejection })
    }

    const event = gateway.parseWebhookEvent(rawBody)
    if (!event.orderId && !event.checkoutId) {
      return res.status(400).json({ message: 'Missing orderId in metadata' })
    }
    const order = await findOrder(event)
    if (!order) {
      return res.status(404).json({ message: 'Order not found' })
    }

    // Every payment event is stored for the admin reconciliation screen
    await recordPaymentTransaction(event, order.order_id)

    // Idempotency guard: don't take stock twice on a repeated webhook
    if (order.status === 'Paid') {
      return res.status(200).json({ message: 'Order already marked paid' })
    }

    if (event.outcome === 'paid') {
      if (!canTransition(order.status, 'Paid')) {
        return res.status(200).json({ message: `Ignored: order is already ${order.status}` })
      }
      const previousStatus = order.status
      try {
        await Order.sequelize.transaction(async (t) => {
          await transitionOrder(order, 'Paid', {
            note: `Payment confirmed by ${gateway.name}`,
            transaction: t,
            changes: { yoco_payment_id: event.paymentId || order.yoco_payment_id },
          })
          // All-or-nothing stock decrement for every item
          await decrementStockForOrder(order.order_id, t)
        })
        return res.status(200).json({ message: 'Order paid, stock decremented' })
      } catch (err) {
        console.error('Could not complete paid order', order.order_id, err)
        // The transaction rolled back, so the saved status is still the old one
        order.status = previousStatus
        await order.update({ status: 'Failed' })
        await logStatus(order.order_id, 'Failed', 'Stock unavailable after payment')
        return res.status(200).json({ message: 'Order failed: stock unavailable', reason: err.message })
      }
    }

    if (event.outcome === 'failed') {
      if (canTransition(order.status, 'Failed')) {
        await transitionOrder(order, 'Failed', { note: `${gateway.name} event: ${event.eventType}` })
      }
      return res.status(200).json({ message: 'Order marked failed' })
    }

    return res.status(200).json({ message: 'Ignored event type' })
  } catch (error) {
    console.error('Webhook error:', error)
    return res.status(500).json({ message: 'Webhook processing failed' })
  }
}

module.exports = { yocoWebhook, verifyWebhook, signWebhook }

// References (Sprint 4 updates)
//
// Title: Verifying the events
// Author: Yoco
// Date: (N/A)
// Version: Yoco Online Payments API
// Availability: https://developer.yoco.com/guides/online-payments/webhooks/verifying-the-events
//
// Title: Standard Webhooks specification
// Author: Standard Webhooks
// Date: (N/A)
// Version: 1.0.0
// Availability: https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md
//
// Title: Crypto: crypto.createHmac(algorithm, key[, options]) | Node.js Documentation
// Author: OpenJS Foundation
// Date: (N/A)
// Version: Node.js 20
// Availability: https://nodejs.org/api/crypto.html#cryptocreatehmacalgorithm-key-options
//
// Title: Crypto: crypto.timingSafeEqual(a, b) | Node.js Documentation
// Author: OpenJS Foundation
// Date: (N/A)
// Version: Node.js 20
// Availability: https://nodejs.org/api/crypto.html#cryptotimingsafeequala-b
//
// Title: Express Object (express.raw) · Express.js 5.x
// Author: OpenJS Foundation
// Date: (N/A)
// Version: Express 5.2.1
// Availability: https://expressjs.com/en/5x/api/express/#expressraw
//
// Title: Transactions | Sequelize
// Author: Sequelize
// Date: (N/A)
// Version: Sequelize 6.37.8
// Availability: https://sequelize.org/docs/v6/other-topics/transactions/
