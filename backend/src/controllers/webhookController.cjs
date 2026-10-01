const crypto = require('crypto')
const { Order } = require('../models/index.cjs')

const YOCO_WEBHOOK_SECRET = process.env.YOCO_WEBHOOK_SECRET

const yocoWebhook = async (req, res) => {
  try {
    // ⚠️ express.raw() must be used on this route so the body is a Buffer
    const rawBody = req.body
    const signature = req.headers['x-yoco-signature']

    if (!signature) {
      return res.status(401).json({ message: 'Missing signature' })
    }

    // Compute expected signature
    const expected = crypto
      .createHmac('sha256', YOCO_WEBHOOK_SECRET)
      .update(rawBody)
      .digest('hex')

    // timingSafeEqual prevents timing attacks
    const sigBuffer = Buffer.from(signature)
    const expectedBuffer = Buffer.from(expected)

    if (
      sigBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(sigBuffer, expectedBuffer)
    ) {
      console.warn('Rejected tampered webhook')
      return res.status(401).json({ message: 'Invalid signature' })
    }

    // Signature valid — parse payload
    const payload = JSON.parse(rawBody.toString())
    const { type, payload: data } = payload

    // Find the order via metadata.orderId we set during checkout
    const orderId = data?.metadata?.orderId
    if (!orderId) {
      return res.status(400).json({ message: 'Missing orderId in metadata' })
    }

    const order = await Order.findByPk(orderId)
    if (!order) {
      return res.status(404).json({ message: 'Order not found' })
    }

    // Map Yoco event types to your status enum
    switch (type) {
      case 'payment.succeeded':
        order.status = 'Paid'
        break
      case 'payment.failed':
        order.status = 'Failed'
        break
      case 'payment.cancelled':
        order.status = 'Failed'
        break
      default:
        // Ignore other events (refunds, etc. — handle later)
        return res.status(200).json({ message: 'Ignored event type' })
    }

    order.yoco_payment_id = data.id || order.yoco_payment_id
    await order.save()

    return res.status(200).json({ message: 'Order updated', status: order.status })
  } catch (error) {
    console.error('Webhook error:', error)
    return res.status(500).json({ message: 'Webhook processing failed' })
  }
}

module.exports = { yocoWebhook }