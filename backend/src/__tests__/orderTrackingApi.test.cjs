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

let nextOrderId = 700
function mockOrder(status, overrides = {}) {
  const order = {
    order_id: nextOrderId,
    status,
    total_amount: '250.00',
    customer_name: 'Tracking Customer',
    customer_email: 'Customer@Example.com',
    customer_contact: '0821234567',
    delivery_address: '1 Test Street',
    created_at: '2026-10-01T08:00:00.000Z',
    OrderStatusHistories: [
      { history_id: 1, status, note: `${status} update`, changed_at: '2026-10-02T08:00:00.000Z' },
    ],
    OrderItems: [],
    ...overrides,
  }
  Order.findByPk.mockResolvedValue(order)
  nextOrderId += 1 // fresh order number per test, so rate limits don't interfere
  return order
}

const track = (body) => request(app).post('/api/orders/track').send(body)

describe('Order tracking API (order number + email)', () => {
  beforeEach(() => jest.clearAllMocks())

  test.each([
    ['Pending', 0],
    ['Paid', 1],
    ['Shipped', 2],
    ['Out for Delivery', 3],
    ['Ready', 3],
    ['Delivered', 4],
    ['Collected', 4],
  ])('returns status history and stage for %s', async (status, stage) => {
    const order = mockOrder(status)

    const res = await track({ order: `ORD-${String(order.order_id).padStart(5, '0')}`, email: ' customer@example.COM ' })

    expect(res.status).toBe(200)
    expect(Order.findByPk).toHaveBeenCalledWith(order.order_id, expect.any(Object))
    expect(res.body.status).toBe(status)
    expect(res.body.current_stage).toBe(stage)
    expect(res.body.history).toEqual(order.OrderStatusHistories)
    expect(res.body).not.toHaveProperty('customer_contact')
    expect(res.body).not.toHaveProperty('payment_reference')
  })

  test('accepts the email stored as contact on quote-converted orders', async () => {
    const order = mockOrder('Pending', { customer_email: null, customer_contact: 'quote@example.com' })
    const res = await track({ order: order.order_id, email: 'quote@example.com' })
    expect(res.status).toBe(200)
  })

  test('a wrong email gets the same 404 as a missing order', async () => {
    const order = mockOrder('Paid')
    const wrongEmail = await track({ order: order.order_id, email: 'someone@else.com' })

    Order.findByPk.mockResolvedValue(null)
    const missing = await track({ order: 999999, email: 'customer@example.com' })

    expect(wrongEmail.status).toBe(404)
    expect(missing.status).toBe(404)
    expect(wrongEmail.body.message).toBe(missing.body.message)
    expect(wrongEmail.body).not.toHaveProperty('delivery_address')
  })

  test('requires both an order number and a valid email', async () => {
    expect((await track({ order: '12' })).status).toBe(400)
    expect((await track({ email: 'a@b.com' })).status).toBe(400)
    expect((await track({ order: 'abc', email: 'a@b.com' })).status).toBe(400)
    expect(Order.findByPk).not.toHaveBeenCalled()
  })

  test('blocks email guessing: 10 wrong attempts per order number per 15 minutes', async () => {
    const order = mockOrder('Paid')
    for (let i = 0; i < 10; i += 1) {
      expect((await track({ order: order.order_id, email: `guess${i}@x.com` })).status).toBe(404)
    }
    const blocked = await track({ order: `ORD-${String(order.order_id).padStart(5, '0')}`, email: 'customer@example.com' })
    expect(blocked.status).toBe(429)
  })

  test('the old public GET endpoint no longer exists', async () => {
    const res = await request(app).get('/api/orders/5/status')
    expect(res.status).toBe(404)
    expect(Order.findByPk).not.toHaveBeenCalled()
  })
})

// References (Sprint 4 updates)
//
// Title: supertest
// Author: Forward Email (ladjs) and contributors
// Date: (N/A)
// Version: 7.2.2
// Availability: https://github.com/forwardemail/supertest
//
// Title: Mock Functions · Jest
// Author: OpenJS Foundation
// Date: (N/A)
// Version: Jest 30.4.2
// Availability: https://jestjs.io/docs/mock-functions
