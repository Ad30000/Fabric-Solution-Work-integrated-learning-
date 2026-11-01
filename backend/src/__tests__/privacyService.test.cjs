// POPIA helpers: consent, access exports, deletion and retention
jest.mock('../models/index.cjs', () => ({
  Order: { findAll: jest.fn() },
  OrderItem: {},
  QuoteRequest: { findAll: jest.fn() },
  QuoteItem: {},
  PrivacyRequest: { findAll: jest.fn() },
}))

const { Op } = require('sequelize')
const { Order, QuoteRequest, PrivacyRequest } = require('../models/index.cjs')
const privacy = require('../services/privacyService.cjs')

const NOW = new Date('2026-11-01T10:00:00Z')
const record = (fields) => ({ ...fields, update: jest.fn(async function (changes) { Object.assign(this, changes); return this }) })

beforeEach(() => jest.clearAllMocks())

describe('consent', () => {
  test('requireConsent only accepts an explicit true', () => {
    expect(() => privacy.requireConsent({ popia_consent: true })).not.toThrow()
    for (const body of [{}, { popia_consent: 'true' }, { popia_consent: false }, null]) {
      expect(() => privacy.requireConsent(body)).toThrow(privacy.ConsentRequiredError)
    }
    expect(new privacy.ConsentRequiredError()).toMatchObject({ status: 400, expose: true })
  })

  test('consentRecord stores the time and policy version', () => {
    expect(privacy.consentRecord(NOW)).toEqual({ consent_at: NOW, privacy_policy_version: privacy.PRIVACY_POLICY_VERSION })
    expect(privacy.PRIVACY_POLICY_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  test('monthsAgo counts back whole months', () => {
    expect(privacy.monthsAgo(24, NOW).toISOString()).toBe('2024-11-01T10:00:00.000Z')
  })
})

describe('anonymising', () => {
  test('a quote keeps its products but loses the personal details', async () => {
    const quote = record({ name: 'Thandi', contact: '082', email: 't@x.co', phone: '082', message: 'hi' })
    await privacy.anonymiseQuote(quote, { now: NOW, transaction: 'tx' })
    expect(quote.update).toHaveBeenCalledWith(
      { name: privacy.REMOVED, contact: privacy.REMOVED, email: null, phone: null, message: null, anonymised_at: NOW },
      { transaction: 'tx' }
    )
  })

  test('an order keeps its total but loses the customer details and address', async () => {
    const order = record({ customer_name: 'Thandi', total_amount: '99.00' })
    await privacy.anonymiseOrder(order, { now: NOW })
    expect(order).toMatchObject({
      customer_name: null,
      customer_email: null,
      customer_phone: null,
      customer_contact: null,
      delivery_address: null,
      anonymised_at: NOW,
      total_amount: '99.00',
    })
  })
})

describe('erasePersonalData (deletion request)', () => {
  test('anonymises unconverted quotes and only orders past the 5-year tax period', async () => {
    const quote = record({ quote_id: 1 })
    const oldOrder = record({ order_id: 1, created_at: '2020-01-01T00:00:00Z' })
    const recentOrder = record({ order_id: 2, created_at: '2026-06-01T00:00:00Z' })
    QuoteRequest.findAll.mockResolvedValue([quote])
    Order.findAll.mockResolvedValue([oldOrder, recentOrder])

    const result = await privacy.erasePersonalData('  T@X.co ', { now: NOW, transaction: 'tx' })

    expect(result).toEqual({ quotesAnonymised: 1, ordersAnonymised: 1, ordersRetained: 1 })
    expect(quote.update).toHaveBeenCalled()
    expect(oldOrder.update).toHaveBeenCalled()
    expect(recentOrder.update).not.toHaveBeenCalled()
    const where = QuoteRequest.findAll.mock.calls[0][0].where
    expect(where[Op.or]).toEqual([{ email: 't@x.co' }, { contact: 't@x.co' }])
    expect(where.status).toEqual({ [Op.ne]: 'Converted' })
  })
})

describe('applyRetentionPolicy', () => {
  test('anonymises quotes older than 24 months and orders older than 5 years', async () => {
    const quotes = [record({}), record({})]
    const orders = [record({})]
    QuoteRequest.findAll.mockResolvedValue(quotes)
    Order.findAll.mockResolvedValue(orders)

    const result = await privacy.applyRetentionPolicy({ now: NOW })

    expect(result).toEqual({ quotesAnonymised: 2, ordersAnonymised: 1 })
    expect(QuoteRequest.findAll.mock.calls[0][0].where.created_at[Op.lt]).toEqual(new Date('2024-11-01T10:00:00Z'))
    expect(Order.findAll.mock.calls[0][0].where.created_at[Op.lt]).toEqual(new Date('2021-11-01T10:00:00Z'))
    for (const item of [...quotes, ...orders]) expect(item.update).toHaveBeenCalled()
  })
})

describe('exportPersonalData (access request)', () => {
  test('collects orders, quotes and earlier requests for one email', async () => {
    Order.findAll.mockResolvedValue([{ order_id: 1 }])
    QuoteRequest.findAll.mockResolvedValue([{ quote_id: 2 }])
    PrivacyRequest.findAll.mockResolvedValue([{ request_id: 3 }])

    const data = await privacy.exportPersonalData('Thandi@Example.com')

    expect(data).toMatchObject({
      email: 'thandi@example.com',
      orders: [{ order_id: 1 }],
      quotes: [{ quote_id: 2 }],
      privacy_requests: [{ request_id: 3 }],
    })
    expect(data.generated_at).toEqual(expect.any(String))
    expect(PrivacyRequest.findAll.mock.calls[0][0].where).toEqual({ email: 'thandi@example.com' })
  })
})

// References
//
// Title: Protection of Personal Information Act 4 of 2013
// Author: Republic of South Africa
// Date: 2013
// Version: Act 4 of 2013
// Availability: https://www.gov.za/documents/protection-personal-information-act
