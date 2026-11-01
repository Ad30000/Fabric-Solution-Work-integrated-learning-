// src/services/privacyService.cjs
// POPIA helpers: proof of consent, data-subject access exports, and removing
// personal details once they are no longer needed (retention) or when a
// customer asks for deletion. Financial records (orders) are kept for the
// tax retention period but stripped of personal details after it.
const { Op } = require('sequelize')

// Bump this whenever the Privacy Policy changes in a material way
const PRIVACY_POLICY_VERSION = '2026-11-01'

const RETENTION = {
  quoteMonths: 24, // unconverted quote requests
  orderYears: 5, // orders and payments (tax records)
}

const REMOVED = 'Removed (POPIA)'

class ConsentRequiredError extends Error {
  constructor() {
    super('Please accept the Terms of Service and Privacy Policy to continue.')
    this.status = 400
    this.expose = true
  }
}

/** Throws unless the request body carries explicit POPIA consent */
function requireConsent(body) {
  if (body?.popia_consent !== true) throw new ConsentRequiredError()
}

function consentRecord(now = new Date()) {
  return { consent_at: now, privacy_policy_version: PRIVACY_POLICY_VERSION }
}

function monthsAgo(months, now = new Date()) {
  const date = new Date(now)
  date.setMonth(date.getMonth() - months)
  return date
}

const normaliseEmail = (value) => String(value || '').trim().toLowerCase()

function models() {
  // Loaded lazily so the pure helpers above work without a database
  return require('../models/index.cjs')
}

function quotesForEmail(email) {
  return { [Op.or]: [{ email }, { contact: email }], anonymised_at: null }
}

function ordersForEmail(email) {
  return { [Op.or]: [{ customer_email: email }, { customer_contact: email }], anonymised_at: null }
}

async function anonymiseQuote(quote, { now = new Date(), transaction } = {}) {
  return quote.update(
    { name: REMOVED, contact: REMOVED, email: null, phone: null, message: null, anonymised_at: now },
    { transaction }
  )
}

async function anonymiseOrder(order, { now = new Date(), transaction } = {}) {
  return order.update(
    {
      customer_name: null,
      customer_email: null,
      customer_phone: null,
      customer_contact: null,
      delivery_address: null,
      anonymised_at: now,
    },
    { transaction }
  )
}

/** Everything we hold about one email address (POPIA s23 access request) */
async function exportPersonalData(rawEmail) {
  const email = normaliseEmail(rawEmail)
  const { Order, OrderItem, QuoteRequest, QuoteItem, PrivacyRequest } = models()
  const [orders, quotes, requests] = await Promise.all([
    Order.findAll({
      where: ordersForEmail(email),
      attributes: [
        'order_id', 'status', 'total_amount', 'customer_name', 'customer_email',
        'customer_phone', 'delivery_address', 'consent_at', 'privacy_policy_version', 'created_at',
      ],
      include: [{ model: OrderItem, attributes: ['product_id', 'color_name', 'quantity', 'unit_price'] }],
    }),
    QuoteRequest.findAll({
      where: quotesForEmail(email),
      attributes: [
        'quote_id', 'status', 'name', 'contact', 'email', 'phone', 'message',
        'submission_channel', 'consent_at', 'privacy_policy_version', 'created_at',
      ],
      include: [{ model: QuoteItem, attributes: ['product_id', 'color_name', 'quantity'] }],
    }),
    PrivacyRequest.findAll({
      where: { email },
      attributes: ['request_id', 'request_type', 'status', 'created_at', 'resolved_at'],
    }),
  ])
  return { email, generated_at: new Date().toISOString(), orders, quotes, privacy_requests: requests }
}

/**
 * Deletion request: remove personal details from unconverted quotes now, and
 * from orders that are past the tax retention period. Newer orders are kept
 * (the law requires it) and reported back so the admin can tell the customer.
 */
async function erasePersonalData(rawEmail, { now = new Date(), transaction } = {}) {
  const email = normaliseEmail(rawEmail)
  const { Order, QuoteRequest } = models()
  const cutoff = monthsAgo(RETENTION.orderYears * 12, now)

  const quotes = await QuoteRequest.findAll({
    where: { ...quotesForEmail(email), status: { [Op.ne]: 'Converted' } },
    transaction,
  })
  for (const quote of quotes) await anonymiseQuote(quote, { now, transaction })

  const orders = await Order.findAll({ where: ordersForEmail(email), transaction })
  const expired = orders.filter((order) => new Date(order.created_at) < cutoff)
  for (const order of expired) await anonymiseOrder(order, { now, transaction })

  return {
    quotesAnonymised: quotes.length,
    ordersAnonymised: expired.length,
    ordersRetained: orders.length - expired.length,
  }
}

/** Scheduled clean-up of personal details we no longer need (POPIA s14) */
async function applyRetentionPolicy({ now = new Date() } = {}) {
  const { Order, QuoteRequest } = models()

  const oldQuotes = await QuoteRequest.findAll({
    where: {
      anonymised_at: null,
      status: { [Op.ne]: 'Converted' },
      created_at: { [Op.lt]: monthsAgo(RETENTION.quoteMonths, now) },
    },
  })
  for (const quote of oldQuotes) await anonymiseQuote(quote, { now })

  const oldOrders = await Order.findAll({
    where: { anonymised_at: null, created_at: { [Op.lt]: monthsAgo(RETENTION.orderYears * 12, now) } },
  })
  for (const order of oldOrders) await anonymiseOrder(order, { now })

  return { quotesAnonymised: oldQuotes.length, ordersAnonymised: oldOrders.length }
}

module.exports = {
  PRIVACY_POLICY_VERSION,
  RETENTION,
  REMOVED,
  ConsentRequiredError,
  requireConsent,
  consentRecord,
  monthsAgo,
  anonymiseQuote,
  anonymiseOrder,
  exportPersonalData,
  erasePersonalData,
  applyRetentionPolicy,
}

// References
//
// Title: Protection of Personal Information Act 4 of 2013 (sections 11, 14, 23-25)
// Author: Republic of South Africa
// Date: 2013
// Version: Act 4 of 2013
// Availability: https://www.gov.za/documents/protection-personal-information-act
//
// Title: Model Querying - Operators | Sequelize
// Author: Sequelize
// Date: (N/A)
// Version: Sequelize 6.37.8
// Availability: https://sequelize.org/docs/v6/core-concepts/model-querying-basics/#operators
