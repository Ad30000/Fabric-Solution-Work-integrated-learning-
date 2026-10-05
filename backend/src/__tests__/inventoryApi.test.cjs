const request = require('supertest')

jest.mock('../models/index.cjs', () => {
  const transaction = {
    commit: jest.fn(),
    rollback: jest.fn(),
    LOCK: { UPDATE: 'UPDATE' },
  }
  return {
    __transaction: transaction,
    sequelize: { transaction: jest.fn(async () => transaction) },
    User: {},
    Product: { findByPk: jest.fn(), findAll: jest.fn() },
    Category: {},
    QuoteRequest: {},
    QuoteItem: {},
    Order: { findAll: jest.fn() },
    OrderItem: {},
    OrderStatusHistory: {},
    InventoryAdjustment: { create: jest.fn(), findAll: jest.fn() },
    PaymentTransaction: { findAll: jest.fn() },
  }
})

process.env.JWT_SECRET = 'unit-test-secret'

const app = require('../app.cjs')
const models = require('../models/index.cjs')
const jwt = require('jsonwebtoken')

function token(role, userId = 55) {
  return jwt.sign(
    { user_id: userId, role, email: `${role}@test.local` },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  )
}

describe('Sprint 3 inventory adjustment API', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    models.sequelize.transaction.mockResolvedValue(models.__transaction)
  })

  test('rejects requests without authentication', async () => {
    const response = await request(app)
      .patch('/api/admin/inventory/10')
      .send({ stock_quantity: 8, reason: 'Stock count' })

    expect(response.status).toBe(401)
    expect(models.Product.findByPk).not.toHaveBeenCalled()
  })

  test('rejects authenticated users who are not admins', async () => {
    const response = await request(app)
      .patch('/api/admin/inventory/10')
      .set('Authorization', `Bearer ${token('customer')}`)
      .send({ stock_quantity: 8, reason: 'Stock count' })

    expect(response.status).toBe(403)
    expect(response.body.message).toBe('Admin access required')
    expect(models.Product.findByPk).not.toHaveBeenCalled()
  })

  test('records the admin, stock change and audit timestamp inside a transaction', async () => {
    const product = {
      product_id: 10,
      stock_quantity: 5,
      update: jest.fn(async function update(values) {
        this.stock_quantity = values.stock_quantity
        return this
      }),
    }
    const auditTimestamp = '2026-10-03T06:30:00.000Z'

    models.Product.findByPk.mockResolvedValue(product)
    models.InventoryAdjustment.create.mockImplementation(async (payload) => ({
      adjustment_id: 501,
      ...payload,
      created_at: auditTimestamp,
    }))

    const response = await request(app)
      .patch('/api/admin/inventory/10')
      .set('Authorization', `Bearer ${token('admin', 99)}`)
      .send({ stock_quantity: 12, reason: 'New shipment received' })

    expect(response.status).toBe(200)
    expect(models.Product.findByPk).toHaveBeenCalledWith('10', {
      transaction: models.__transaction,
      lock: models.__transaction.LOCK.UPDATE,
    })
    expect(product.update).toHaveBeenCalledWith(
      { stock_quantity: 12 },
      { transaction: models.__transaction }
    )
    expect(models.InventoryAdjustment.create).toHaveBeenCalledWith(
      {
        product_id: 10,
        variant_id: null, // product without colours
        admin_id: 99,
        old_quantity: 5,
        new_quantity: 12,
        change_amount: 7,
        reason: 'New shipment received',
      },
      { transaction: models.__transaction }
    )
    expect(response.body.adjustment.admin_id).toBe(99)
    expect(response.body.adjustment.created_at).toBe(auditTimestamp)
    expect(models.__transaction.commit).toHaveBeenCalledTimes(1)
    expect(models.__transaction.rollback).not.toHaveBeenCalled()
  })
})
