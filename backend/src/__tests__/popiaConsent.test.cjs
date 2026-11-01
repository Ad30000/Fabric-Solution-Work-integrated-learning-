// POPIA: orders and quotes are refused without explicit consent, and the
// consent time and Privacy Policy version are stored with them.
const request = require('supertest')

jest.mock('../models/index.cjs', () => {
  const transaction = { commit: jest.fn(), rollback: jest.fn(), LOCK: { UPDATE: 'UPDATE' } }
  const sequelize = { transaction: jest.fn() }
  return {
    __transaction: transaction,
    sequelize, User: {}, Category: {}, ProductVariant: undefined,
    Product: { findAll: jest.fn() },
    Order: { create: jest.fn(), sequelize },
    OrderItem: { bulkCreate: jest.fn() },
    OrderStatusHistory: { create: jest.fn() },
    QuoteRequest: { create: jest.fn(), findByPk: jest.fn(async (id) => ({ quote_id: id })) },
    QuoteItem: { bulkCreate: jest.fn() },
    InventoryAdjustment: {}, PaymentTransaction: {},
  }
})
jest.mock('../services/yocoService.cjs', () => ({
  createCheckout: jest.fn(async () => ({ checkoutId: 'ch', redirectUrl: 'https://pay' })),
}))

const app = require('../app.cjs')
const models = require('../models/index.cjs')
const { PRIVACY_POLICY_VERSION } = require('../services/privacyService.cjs')

const PRODUCT = { product_id: 1, name: 'Velvet', price: '100.00', on_sale: false, stock_quantity: 10, is_active: true }
const order = (extra = {}) => ({
  items: [{ product_id: 1, quantity: 1 }],
  delivery_address: '1 Road, Durban',
  customer: { fullName: 'Thandi', email: 't@x.co', phone: '082' },
  ...extra,
})
const quote = (extra = {}) => ({
  name: 'Thandi',
  contact: '0821234567',
  items: [{ product_id: 1, quantity: 2 }],
  ...extra,
})

beforeEach(() => {
  jest.clearAllMocks()
  models.sequelize.transaction.mockImplementation(async (fn) => (fn ? fn('tx') : models.__transaction))
  models.Product.findAll.mockResolvedValue([PRODUCT])
  models.Order.create.mockImplementation(async (d) => ({ order_id: 1, ...d, save: jest.fn() }))
  models.QuoteRequest.create.mockImplementation(async (d) => ({ quote_id: 5, ...d }))
})

describe('checkout', () => {
  test.each([undefined, false, 'yes'])('is refused when popia_consent is %p', async (consent) => {
    const res = await request(app).post('/api/orders').send(order({ popia_consent: consent }))
    expect(res.status).toBe(400)
    expect(res.body.message).toMatch(/Terms of Service and Privacy Policy/)
    expect(models.Order.create).not.toHaveBeenCalled()
  })

  test('stores when consent was given and to which policy version', async () => {
    const res = await request(app).post('/api/orders').send(order({ popia_consent: true }))
    expect(res.status).toBe(201)
    expect(models.Order.create).toHaveBeenCalledWith(
      expect.objectContaining({ consent_at: expect.any(Date), privacy_policy_version: PRIVACY_POLICY_VERSION }),
      { transaction: 'tx' }
    )
  })
})

describe('quote requests', () => {
  test('are refused without consent', async () => {
    const res = await request(app).post('/api/quotes').send(quote())
    expect(res.status).toBe(400)
    expect(models.QuoteRequest.create).not.toHaveBeenCalled()
  })

  test('store the consent record (website and WhatsApp)', async () => {
    for (const channel of ['Website', 'WhatsApp']) {
      const res = await request(app)
        .post('/api/quotes')
        .send(quote({ popia_consent: true, submission_channel: channel }))
      expect(res.status).toBe(201)
    }
    expect(models.QuoteRequest.create).toHaveBeenCalledTimes(2)
    for (const [values] of models.QuoteRequest.create.mock.calls) {
      expect(values).toMatchObject({ consent_at: expect.any(Date), privacy_policy_version: PRIVACY_POLICY_VERSION })
    }
  })
})

// References
//
// Title: Protection of Personal Information Act 4 of 2013 (section 11)
// Author: Republic of South Africa
// Date: 2013
// Version: Act 4 of 2013
// Availability: https://www.gov.za/documents/protection-personal-information-act
