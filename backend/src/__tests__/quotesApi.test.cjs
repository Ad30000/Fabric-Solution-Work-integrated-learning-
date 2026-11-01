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
    User: { findOne: jest.fn() },
    Product: { findAll: jest.fn(), findByPk: jest.fn() },
    Category: { findAll: jest.fn() },
    QuoteRequest: { create: jest.fn(), findByPk: jest.fn(), findAll: jest.fn() },
    QuoteItem: { bulkCreate: jest.fn(), findAll: jest.fn() },
    Order: { create: jest.fn(), findByPk: jest.fn(), findAll: jest.fn() },
    OrderItem: { bulkCreate: jest.fn() },
    OrderStatusHistory: { create: jest.fn() },
    InventoryAdjustment: { create: jest.fn(), findAll: jest.fn() },
    PaymentTransaction: { findAll: jest.fn() },
  }
})

process.env.JWT_SECRET = 'unit-test-secret'

const app = require('../app.cjs')
const models = require('../models/index.cjs')
const jwt = require('jsonwebtoken')

function adminToken(userId = 41) {
  return jwt.sign(
    { user_id: userId, role: 'admin', email: 'admin@test.local' },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  )
}

describe('Sprint 3 quote request API', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    models.sequelize.transaction.mockResolvedValue(models.__transaction)
  })

  test('creates a quote request with the selected catalogue products', async () => {
    models.Product.findAll.mockResolvedValue([
      { product_id: 1, name: 'Bolt Pack', price: '50.00' },
      { product_id: 2, name: 'Fabric Roll', price: '100.00' },
    ])
    models.QuoteRequest.create.mockResolvedValue({ quote_id: 101 })
    models.QuoteItem.bulkCreate.mockResolvedValue([])
    models.QuoteRequest.findByPk.mockResolvedValue({
      quote_id: 101,
      name: 'Anele Customer',
      contact: '0821234567',
      status: 'New',
      QuoteItems: [
        { product_id: 1, quantity: 2 },
        { product_id: 2, quantity: 1 },
      ],
    })

    const response = await request(app).post('/api/quotes').send({
      popia_consent: true,
      name: 'Anele Customer',
      contact: '0821234567',
      email: 'anele@example.com',
      phone: '0821234567',
      message: 'Please include delivery.',
      submission_channel: 'Website',
      items: [
        { product_id: 1, quantity: 2 },
        { product_id: 2, quantity: 1 },
      ],
    })

    expect(response.status).toBe(201)
    expect(models.Product.findAll).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { product_id: [1, 2], is_active: true },
        transaction: models.__transaction,
      })
    )
    expect(models.QuoteRequest.create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Anele Customer',
        contact: '0821234567',
        email: 'anele@example.com',
        phone: '0821234567',
        message: 'Please include delivery.',
        submission_channel: 'Website',
        status: 'New',
      }),
      { transaction: models.__transaction }
    )
    expect(models.QuoteItem.bulkCreate).toHaveBeenCalledWith(
      [
        // Products without colours: no colour on the line
        { quote_id: 101, product_id: 1, quantity: 2, variant_id: null, color_name: null },
        { quote_id: 101, product_id: 2, quantity: 1, variant_id: null, color_name: null },
      ],
      { transaction: models.__transaction }
    )
    expect(models.__transaction.commit).toHaveBeenCalledTimes(1)
    expect(response.body.quote.quote_id).toBe(101)
  })

  test('lists quotes newest first by asking Sequelize for descending created_at order', async () => {
    const sortedQuotes = [
      { quote_id: 202, created_at: '2026-10-03T08:00:00.000Z' },
      { quote_id: 201, created_at: '2026-10-01T08:00:00.000Z' },
    ]
    models.QuoteRequest.findAll.mockResolvedValue(sortedQuotes)

    const response = await request(app)
      .get('/api/admin/quotes')
      .set('Authorization', `Bearer ${adminToken()}`)

    expect(response.status).toBe(200)
    expect(models.QuoteRequest.findAll).toHaveBeenCalledWith(
      expect.objectContaining({ order: [['created_at', 'DESC']] })
    )
    expect(response.body.quotes.map((quote) => quote.quote_id)).toEqual([202, 201])
  })

  test('allows an admin to assign a price to a quote', async () => {
    const quote = {
      quote_id: 301,
      status: 'New',
      update: jest.fn().mockResolvedValue(undefined),
    }
    models.QuoteRequest.findByPk
      .mockResolvedValueOnce(quote)
      .mockResolvedValueOnce({ quote_id: 301, admin_price: '1450.50', status: 'Priced' })

    const response = await request(app)
      .patch('/api/admin/quotes/301/price')
      .set('Authorization', `Bearer ${adminToken()}`)
      .send({ admin_price: 1450.5 })

    expect(response.status).toBe(200)
    expect(quote.update).toHaveBeenCalledWith({ admin_price: '1450.50', status: 'Priced' })
    expect(response.body.quote).toEqual(
      expect.objectContaining({ quote_id: 301, admin_price: '1450.50', status: 'Priced' })
    )
  })

  test('converts a priced quote into a fully formed order using stored customer details', async () => {
    const quote = {
      quote_id: 401,
      user_id: null,
      name: 'Stored Quote Customer',
      contact: '0835550101',
      admin_price: '600.00',
      converted_order_id: null,
      update: jest.fn().mockResolvedValue(undefined),
    }
    models.QuoteRequest.findByPk.mockResolvedValue(quote)
    models.QuoteItem.findAll.mockResolvedValue([
      { quote_item_id: 1, product_id: 11, quantity: 2, Product: { price: '100.00' } },
      { quote_item_id: 2, product_id: 12, quantity: 1, Product: { price: '200.00' } },
    ])
    models.Order.create.mockResolvedValue({ order_id: 9001 })
    models.OrderItem.bulkCreate.mockResolvedValue([])
    models.OrderStatusHistory.create.mockResolvedValue({ history_id: 1 })
    models.Order.findByPk.mockResolvedValue({
      order_id: 9001,
      customer_name: 'Stored Quote Customer',
      customer_contact: '0835550101',
      total_amount: '600.00',
      status: 'Pending',
      OrderItems: [],
    })

    const response = await request(app)
      .post('/api/admin/quotes/401/convert')
      .set('Authorization', `Bearer ${adminToken(77)}`)
      .send({})

    expect(response.status).toBe(201)
    expect(models.Order.create).toHaveBeenCalledWith(
      {
        user_id: null,
        quote_id: 401,
        customer_name: 'Stored Quote Customer',
        customer_contact: '0835550101',
        customer_email: null,
        customer_phone: '0835550101',
        status: 'Pending',
        total_amount: '600.00',
        delivery_address: null,
        consent_at: null,
        privacy_policy_version: null,
      },
      { transaction: models.__transaction }
    )
    expect(models.OrderItem.bulkCreate).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ order_id: 9001, product_id: 11, quantity: 2 }),
        expect.objectContaining({ order_id: 9001, product_id: 12, quantity: 1 }),
      ]),
      { transaction: models.__transaction }
    )
    expect(models.OrderStatusHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({
        order_id: 9001,
        status: 'Pending',
        changed_by_admin_id: 77,
      }),
      { transaction: models.__transaction }
    )
    expect(quote.update).toHaveBeenCalledWith(
      { status: 'Converted', converted_order_id: 9001 },
      { transaction: models.__transaction }
    )
    expect(models.__transaction.commit).toHaveBeenCalledTimes(1)
    expect(response.body.order.order_id).toBe(9001)
  })
})
