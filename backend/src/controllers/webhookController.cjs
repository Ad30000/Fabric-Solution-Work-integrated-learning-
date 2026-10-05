const crypto = require('crypto')
const {
  Order,
  OrderStatusHistory,
  PaymentTransaction,
} = require('../models/index.cjs')
const { decrementStockForOrder } = require('../services/stockService.cjs')

// Yoco signs webhooks the "Standard Webhooks" way (developer.yoco.com ->
// Webhooks -> Verifying the events):
//   signed content = `${webhook-id}.${webhook-timestamp}.${raw body}`
//   key            = base64-decode(secret without the "whsec_" prefix)
//   header         = "v1,<base64 HMAC-SHA256>" (space-separated list)
// The secret comes back ONCE when the webhook is registered
// (npm run yoco:webhook -- <url>) and goes in YOCO_WEBHOOK_SECRET.
const TIMESTAMP_TOLERANCE_SECONDS = 5 * 60

function webhookKey(secret) {
  const value = String(secret || '').trim()
  const encoded = value.startsWith('whsec_') ? value.slice('whsec_'.length) : value
  return Buffer.from(encoded, 'base64')
}

function signWebhook(secret, id, timestamp, rawBody) {
  return crypto
    .createHmac('sha256', webhookKey(secret))
    .update(`${id}.${timestamp}.${rawBody}`)
    .digest('base64')
}

function safeEqual(a, b) {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  return left.length === right.length && crypto.timingSafeEqual(left, right)
}

// Returns null when valid, otherwise the reason it was rejected
function verifyWebhook(headers, rawBody, secret, now = Date.now()) {
  const id = headers['webhook-id']
  const timestamp = headers['webhook-timestamp']
  const signatureHeader = headers['webhook-signature']
  if (!id || !timestamp || !signatureHeader) return 'Missing signature'

  const seconds = Number(timestamp)
  if (!Number.isFinite(seconds) || Math.abs(now / 1000 - seconds) > TIMESTAMP_TOLERANCE_SECONDS) {
    return 'Stale or invalid timestamp'
  }

  const expected = signWebhook(secret, id, timestamp, rawBody)
  const matches = String(signatureHeader)
    .split(' ')
    .map((entry) => entry.split(',')[1] || '')
    .some((candidate) => safeEqual(candidate, expected))
  return matches ? null : 'Invalid signature'
}

const PAYMENT_EVENT_STATUS = {
  'payment.succeeded': 'Paid',
  'payment.failed': 'Failed',
  'payment.cancelled': 'Failed',
}

// Idempotent: Yoco retries webhooks, so only insert each payment id once.
// Never lets a logging problem break the webhook response.
async function recordPaymentTransaction(type, data, orderId) {
  const status = PAYMENT_EVENT_STATUS[type]
  if (!status || !data?.id) return
  try {
    const existing = await PaymentTransaction.findOne({
      where: { yoco_payment_id: data.id },
    })
    if (existing) return
    await PaymentTransaction.create({
      yoco_payment_id: data.id,
      order_id: orderId,
      amount: (Number(data.amount || 0) / 100).toFixed(2), // Yoco sends cents
      status,
      gateway_created_at: data.createdDate || data.created_at || new Date(),
    })
  } catch (err) {
    console.error('Could not record payment transaction', data?.id, err.message)
  }
}

async function logStatus(orderId, status, note) {
  try {
    await OrderStatusHistory.create({ order_id: orderId, status, note })
  } catch (err) {
    console.error('Could not record order status history', orderId, err.message)
  }
}

const yocoWebhook = async (req, res) => {
  try {
    const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : ''
    const secret = process.env.YOCO_WEBHOOK_SECRET

    if (!req.headers['webhook-signature']) {
      return res.status(401).json({ message: 'Missing signature' })
    }
    if (!secret) {
      console.error('YOCO_WEBHOOK_SECRET is not set - cannot verify Yoco webhooks')
      return res.status(500).json({ message: 'Webhook not configured' })
    }

    const rejection = verifyWebhook(req.headers, rawBody, secret)
    if (rejection) {
      console.warn(`Rejected Yoco webhook: ${rejection}`)
      return res.status(401).json({ message: rejection })
    }

    const { type, payload: data } = JSON.parse(rawBody)

    // Our checkout puts orderId in the metadata; Yoco also adds checkoutId,
    // which we saved on the order when the checkout was created.
    const orderId = data?.metadata?.orderId
    const checkoutId = data?.metadata?.checkoutId
    let order = null
    if (orderId) order = await Order.findByPk(orderId)
    if (!order && checkoutId) {
      order = await Order.findOne({ where: { yoco_payment_id: checkoutId } })
    }
    if (!orderId && !checkoutId) {
      return res.status(400).json({ message: 'Missing orderId in metadata' })
    }
    if (!order) {
      return res.status(404).json({ message: 'Order not found' })
    }

    // Sprint 3: persist every Yoco payment event so the admin payment
    // reconciliation screen compares real gateway data with order records.
    await recordPaymentTransaction(type, data, order.order_id)

    // Idempotency guard — don't re-decrement on duplicate webhooks
    if (order.status === 'Paid') {
      return res.status(200).json({ message: 'Order already marked paid' })
    }

    switch (type) {
      case 'payment.succeeded': {
        const sequelize = Order.sequelize

        try {
          await sequelize.transaction(async (t) => {
            // 1) Update order status
            order.status = 'Paid'
            order.yoco_payment_id = data.id || order.yoco_payment_id
            await order.save({ transaction: t })

            await OrderStatusHistory.create(
              {
                order_id: order.order_id,
                status: 'Paid',
                note: 'Payment confirmed by Yoco',
              },
              { transaction: t }
            )

            // 2) Atomically decrement stock for every item
            await decrementStockForOrder(order.order_id, t)
          })

          return res.status(200).json({ message: 'Order paid, stock decremented' })
        } catch (err) {
          console.error('Stock decrement failed for order', order.order_id, err)

          // Roll back the order status to Failed so we don't leave it as Paid
          await order.update({ status: 'Failed' })
          await logStatus(order.order_id, 'Failed', 'Stock unavailable after payment')

          return res.status(200).json({
            message: 'Order failed: stock unavailable',
            reason: err.message,
          })
        }
      }

      case 'payment.failed':
      case 'payment.cancelled':
        order.status = 'Failed'
        await order.save()
        await logStatus(order.order_id, 'Failed', `Yoco event: ${type}`)
        return res.status(200).json({ message: 'Order marked failed' })

      default:
        return res.status(200).json({ message: 'Ignored event type' })
    }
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
