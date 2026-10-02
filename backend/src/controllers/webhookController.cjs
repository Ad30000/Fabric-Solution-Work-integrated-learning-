const crypto = require('crypto')
const { Order, OrderItem, Product } = require('../models/index.cjs')
const { decrementStockForOrder } = require('../services/stockService.cjs')

const YOCO_WEBHOOK_SECRET = process.env.YOCO_WEBHOOK_SECRET

const yocoWebhook = async (req, res) => {
  try {
    const rawBody = req.body
    const signature = req.headers['x-yoco-signature']

    if (!signature) {
      return res.status(401).json({ message: 'Missing signature' })
    }

    const expected = crypto
      .createHmac('sha256', YOCO_WEBHOOK_SECRET)
      .update(rawBody)
      .digest('hex')

    const sigBuffer = Buffer.from(signature)
    const expectedBuffer = Buffer.from(expected)

    if (
      sigBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(sigBuffer, expectedBuffer)
    ) {
      console.warn('Rejected tampered webhook')
      return res.status(401).json({ message: 'Invalid signature' })
    }

    const payload = JSON.parse(rawBody.toString())
    const { type, payload: data } = payload

    const orderId = data?.metadata?.orderId
    if (!orderId) {
      return res.status(400).json({ message: 'Missing orderId in metadata' })
    }

    const order = await Order.findByPk(orderId)
    if (!order) {
      return res.status(404).json({ message: 'Order not found' })
    }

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

            // 2) Atomically decrement stock for every item
            await decrementStockForOrder(order.order_id, t)
          })

          return res.status(200).json({ message: 'Order paid, stock decremented' })
        } catch (err) {
          console.error('Stock decrement failed for order', orderId, err)

          // Roll back the order status to Failed so we don't leave it as Paid
          await order.update({ status: 'Failed' })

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
        return res.status(200).json({ message: 'Order marked failed' })

      default:
        return res.status(200).json({ message: 'Ignored event type' })
    }
  } catch (error) {
    console.error('Webhook error:', error)
    return res.status(500).json({ message: 'Webhook processing failed' })
  }
}

module.exports = { yocoWebhook }