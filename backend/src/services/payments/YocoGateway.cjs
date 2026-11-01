// src/services/payments/YocoGateway.cjs
// Concrete STRATEGY for Yoco, and an ADAPTER that converts Yoco's webhook
// format into the app's own payment event shape.
const crypto = require('crypto')
const PaymentGateway = require('./PaymentGateway.cjs')
const yocoService = require('../yocoService.cjs')

// Yoco signs webhooks the "Standard Webhooks" way (developer.yoco.com ->
// Webhooks -> Verifying the events):
//   signed content = `${webhook-id}.${webhook-timestamp}.${raw body}`
//   key            = base64-decode(secret without the "whsec_" prefix)
//   header         = "v1,<base64 HMAC-SHA256>" (space-separated list)
const TIMESTAMP_TOLERANCE_SECONDS = 5 * 60

const EVENT_OUTCOME = {
  'payment.succeeded': 'paid',
  'payment.failed': 'failed',
  'payment.cancelled': 'failed',
}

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
function verifyStandardWebhook(headers, rawBody, secret, now = Date.now()) {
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

class YocoGateway extends PaymentGateway {
  constructor({ webhookSecret = process.env.YOCO_WEBHOOK_SECRET } = {}) {
    super()
    this.webhookSecret = webhookSecret
  }

  get name() {
    return 'yoco'
  }

  get isWebhookConfigured() {
    return Boolean(this.webhookSecret)
  }

  createCheckout(input) {
    return yocoService.createCheckout(input)
  }

  verifyWebhook(headers, rawBody, now = Date.now()) {
    return verifyStandardWebhook(headers, rawBody, this.webhookSecret, now)
  }

  parseWebhookEvent(rawBody) {
    const { type, payload: data = {} } = JSON.parse(rawBody)
    return {
      outcome: EVENT_OUTCOME[type] || 'ignored',
      eventType: type,
      paymentId: data.id || null,
      orderId: data.metadata?.orderId || null,
      checkoutId: data.metadata?.checkoutId || null,
      amount: Number(data.amount || 0) / 100, // Yoco sends cents
      createdAt: data.createdDate || data.created_at || null,
    }
  }
}

module.exports = { YocoGateway, verifyStandardWebhook, signWebhook, TIMESTAMP_TOLERANCE_SECONDS }

// References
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
// Title: Crypto: crypto.timingSafeEqual(a, b) | Node.js Documentation
// Author: OpenJS Foundation
// Date: (N/A)
// Version: Node.js 20
// Availability: https://nodejs.org/api/crypto.html#cryptotimingsafeequala-b
