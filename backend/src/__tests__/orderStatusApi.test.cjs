// PATCH /api/admin/orders/:id/status goes through the order State machine
const request = require('supertest')

jest.mock('../models/index.cjs', () => {
  const transaction = { commit: jest.fn(), rollback: jest.fn(), LOCK: { UPDATE: 'UPDATE' } }
  return {
    __transaction: transaction,
    sequelize: { transaction: jest.fn(async () => transaction) },
    User: {}, Product: {}, Category: {}, QuoteRequest: {}, QuoteItem: {},
    Order: { findByPk: jest.fn() },
    OrderItem: {},
    OrderStatusHistory: { create: jest.fn() },
    InventoryAdjustment: {}, PaymentTransaction: {},
  }
})

process.env.JWT_SECRET = 'unit-test-secret'

const jwt = require('jsonwebtoken')
const app = require('../app.cjs')
const models = require('../models/index.cjs')

const adminToken = jwt.sign({ user_id: 3, role: 'admin', email: 'a@test.local' }, process.env.JWT_SECRET)
const patch = (id, body) =>
  request(app).patch(`/api/admin/orders/${id}/status`).set('Authorization', `Bearer ${adminToken}`).send(body)

beforeEach(() => jest.clearAllMocks())

test('moves a paid order to Shipped and records who did it', async () => {
  const order = { order_id: 8, status: 'Paid', save: jest.fn() }
  models.Order.findByPk.mockResolvedValue(order)

  const res = await patch(8, { status: 'Shipped', note: 'Courier' })

  expect(res.status).toBe(200)
  expect(res.body).toEqual({
    message: 'Order status updated',
    order_id: 8,
    status: 'Shipped',
    allowed_next: ['Out for Delivery', 'Ready'],
  })
  expect(models.OrderStatusHistory.create).toHaveBeenCalledWith(
    { order_id: 8, status: 'Shipped', note: 'Courier', changed_by_admin_id: 3 },
    { transaction: models.__transaction }
  )
  expect(models.__transaction.commit).toHaveBeenCalled()
})

test('refuses an invalid jump and lists the allowed next statuses', async () => {
  models.Order.findByPk.mockResolvedValue({ order_id: 8, status: 'Pending', save: jest.fn() })

  const res = await patch(8, { status: 'Delivered' })

  expect(res.status).toBe(400)
  expect(res.body).toEqual({ message: 'Cannot transition from "Pending" to "Delivered".', allowedNext: ['Paid', 'Failed'] })
  expect(models.__transaction.rollback).toHaveBeenCalled()
  expect(models.OrderStatusHistory.create).not.toHaveBeenCalled()
})

test('needs a status and an existing order', async () => {
  expect((await patch(8, {})).status).toBe(400)
  models.Order.findByPk.mockResolvedValue(null)
  expect((await patch(99, { status: 'Shipped' })).status).toBe(404)
})
