const request = require('supertest')

jest.mock('../models/index.cjs', () => ({
  sequelize: { transaction: jest.fn() },
  User: {},
  Product: { findAll: jest.fn() },
  Category: {},
  QuoteRequest: { findAll: jest.fn() },
  QuoteItem: {},
  Order: { findAll: jest.fn() },
  OrderItem: {},
  OrderStatusHistory: {},
  InventoryAdjustment: {},
  PaymentTransaction: { findAll: jest.fn() },
}))

process.env.JWT_SECRET = 'unit-test-secret'

const app = require('../app.cjs')
const { Order, PaymentTransaction } = require('../models/index.cjs')
const jwt = require('jsonwebtoken')

function adminToken() {
  return jwt.sign(
    { user_id: 42, role: 'admin', email: 'admin@test.local' },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  )
}

function sequelizeRow(data) {
  return { ...data, toJSON: () => ({ ...data }) }
}

describe('Sprint 3 payment tracking/reconciliation API', () => {
  beforeEach(() => jest.clearAllMocks())

  test('flags a deliberately mismatched Yoco webhook transaction for review', async () => {
    // The Sprint 3 code reconciles persisted gateway transactions. This mock represents
    // the Yoco webhook ingestion boundary that supplies the persisted transaction row.
    const mockYocoWebhookHandler = jest.fn((payload) =>
      sequelizeRow({
        payment_id: 71,
        yoco_payment_id: payload.id,
        order_id: 900,
        amount: payload.amount,
        status: 'Paid',
        gateway_created_at: payload.created_at,
        created_at: payload.created_at,
      })
    )

    const webhookPayload = {
      id: 'yoco-pay-mismatch',
      amount: '999.00',
      created_at: '2026-10-03T06:00:00.000Z',
    }
    const webhookTransaction = mockYocoWebhookHandler(webhookPayload)

    PaymentTransaction.findAll.mockResolvedValue([webhookTransaction])
    Order.findAll.mockResolvedValue([
      sequelizeRow({
        order_id: 900,
        yoco_payment_id: 'yoco-pay-mismatch',
        total_amount: '450.00',
        status: 'Paid',
        created_at: '2026-10-03T05:50:00.000Z',
      }),
    ])

    const response = await request(app)
      .get('/api/admin/payments/reconciliation')
      .set('Authorization', `Bearer ${adminToken()}`)

    expect(mockYocoWebhookHandler).toHaveBeenCalledWith(webhookPayload)
    expect(response.status).toBe(200)
    expect(response.body.summary).toEqual({
      total_records: 1,
      mismatches: 1,
      reconciled: 0,
    })
    expect(response.body.records[0]).toEqual(
      expect.objectContaining({
        yoco_payment_id: 'yoco-pay-mismatch',
        order_id: 900,
        payment_amount: 999,
        order_amount: 450,
        mismatch: true,
      })
    )
    expect(response.body.records[0].issues).toContain('Amount mismatch')
  })
})
