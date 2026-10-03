const request = require('supertest')

jest.mock('../models/index.cjs', () => ({
  sequelize: { transaction: jest.fn() },
  User: {},
  Product: {},
  Category: {},
  QuoteRequest: {},
  QuoteItem: {},
  Order: { findByPk: jest.fn(), findAll: jest.fn() },
  OrderItem: {},
  OrderStatusHistory: {},
  InventoryAdjustment: {},
  PaymentTransaction: {},
}))

const app = require('../app.cjs')
const { Order } = require('../models/index.cjs')

describe('Sprint 3 order tracking API', () => {
  beforeEach(() => jest.clearAllMocks())

  test.each([
    ['Pending', 0],
    ['Paid', 1],
    ['Shipped', 2],
    ['Out for Delivery', 3],
    ['Delivered', 4],
  ])('returns status history and tracking stage for %s', async (status, expectedStage) => {
    const history = [
      {
        history_id: expectedStage + 1,
        status,
        note: `${status} update`,
        changed_at: `2026-10-0${expectedStage + 1}T09:00:00.000Z`,
      },
    ]

    Order.findByPk.mockResolvedValue({
      order_id: 700 + expectedStage,
      status,
      total_amount: '250.00',
      customer_name: 'Tracking Customer',
      customer_contact: 'customer@example.com',
      delivery_address: '1 Test Street',
      yoco_payment_id: expectedStage > 0 ? `pay-${expectedStage}` : null,
      created_at: '2026-10-01T08:00:00.000Z',
      OrderStatusHistories: history,
      OrderItems: [],
    })

    const response = await request(app).get(`/api/orders/${700 + expectedStage}/status`)

    expect(response.status).toBe(200)
    expect(response.body.status).toBe(status)
    expect(response.body.current_stage).toBe(expectedStage)
    expect(response.body.history).toEqual(history)
  })

  test.each([
    ['Ready', 3],
    ['Collected', 4],
  ])('maps the collection branch status %s to stage %i', async (status, expectedStage) => {
    Order.findByPk.mockResolvedValue({
      order_id: 800,
      status,
      total_amount: '100.00',
      customer_name: 'Collection Customer',
      customer_contact: '0820000000',
      delivery_address: null,
      yoco_payment_id: 'pay-collection',
      created_at: '2026-10-01T08:00:00.000Z',
      OrderStatusHistories: [{ history_id: 1, status, note: null, changed_at: '2026-10-03T08:00:00.000Z' }],
      OrderItems: [],
    })

    const response = await request(app).get('/api/orders/800/status')

    expect(response.status).toBe(200)
    expect(response.body.current_stage).toBe(expectedStage)
  })
})
