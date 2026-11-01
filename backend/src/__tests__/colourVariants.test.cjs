// Product colours: each colour has its own stock and is recorded on orders,
// quotes and stock adjustments.
const request = require('supertest')
const jwt = require('jsonwebtoken')

process.env.JWT_SECRET = 'test-secret'

jest.mock('../models/index.cjs', () => {
  const transaction = { LOCK: { UPDATE: 'UPDATE' }, commit: jest.fn(), rollback: jest.fn() }
  const sequelize = {
    transaction: jest.fn(async (fn) => (typeof fn === 'function' ? fn(transaction) : transaction)),
    literal: jest.fn((sql) => ({ sql })),
  }
  return {
    __transaction: transaction,
    sequelize,
    User: { findOne: jest.fn() },
    Category: {},
    Product: { findAll: jest.fn(), findByPk: jest.fn(), update: jest.fn(), sequelize },
    ProductVariant: { findAll: jest.fn(), update: jest.fn(), create: jest.fn(), sequelize },
    Order: { create: jest.fn(), sequelize },
    OrderItem: { bulkCreate: jest.fn(), findAll: jest.fn() },
    OrderStatusHistory: { create: jest.fn() },
    QuoteRequest: { create: jest.fn(), findByPk: jest.fn() },
    QuoteItem: { bulkCreate: jest.fn() },
    InventoryAdjustment: { create: jest.fn() },
    PaymentTransaction: {},
  }
})
jest.mock('../services/yocoService.cjs', () => ({
  createCheckout: jest.fn(async () => ({ checkoutId: 'ch_1', redirectUrl: 'https://pay.yoco.com/x' })),
}))

const app = require('../app.cjs')
const models = require('../models/index.cjs')
const { parseVariantsInput, saveVariants } = require('../services/variantService.cjs')
const { decrementStockForOrder } = require('../services/stockService.cjs')

const velvet = { product_id: 1, name: 'Velvet', price: '200.00', stock_quantity: 8, is_active: true }
const navy = { variant_id: 11, product_id: 1, color_name: 'Navy', stock_quantity: 5 }
const red = { variant_id: 12, product_id: 1, color_name: 'Red', stock_quantity: 3 }
const customer = { fullName: 'Thandi', email: 't@example.com', phone: '0821234567' }

function checkout(items) {
  return request(app).post('/api/orders').send({ items, delivery_address: '1 Road, Durban', customer, popia_consent: true })
}

beforeEach(() => {
  jest.clearAllMocks()
  models.Product.findAll.mockResolvedValue([velvet])
  models.ProductVariant.findAll.mockResolvedValue([navy, red])
  models.Order.create.mockImplementation(async (data) => ({ order_id: 50, ...data, save: jest.fn() }))
})

describe('checkout with colours', () => {
  test('a product with colours needs a colour', async () => {
    const res = await checkout([{ product_id: 1, quantity: 1 }])
    expect(res.statusCode).toBe(400)
    expect(res.body.message).toBe('Please choose a colour for Velvet.')
  })

  test('a colour from another product (or a removed colour) is refused', async () => {
    const res = await checkout([{ product_id: 1, variant_id: 99, quantity: 1 }])
    expect(res.statusCode).toBe(400)
    expect(res.body.message).toMatch(/no longer available/)
  })

  test("more than that colour's stock is refused with a clear message", async () => {
    const res = await checkout([{ product_id: 1, variant_id: 12, quantity: 4 }])
    expect(res.statusCode).toBe(409)
    expect(res.body.message).toBe('Only 3 of Velvet (Red) left in stock. Please lower the quantity.')
  })

  test('two colours of one product become two order lines with the colour saved', async () => {
    const res = await checkout([
      { product_id: 1, variant_id: 11, quantity: 2 },
      { product_id: 1, variant_id: 12, quantity: 1 },
      { product_id: 1, variant_id: 11, quantity: 1 }, // same colour again: merged
    ])
    expect(res.statusCode).toBe(201)
    expect(models.OrderItem.bulkCreate).toHaveBeenCalledWith(
      [
        expect.objectContaining({ product_id: 1, variant_id: 11, color_name: 'Navy', quantity: 3, unit_price: 200 }),
        expect.objectContaining({ product_id: 1, variant_id: 12, color_name: 'Red', quantity: 1, unit_price: 200 }),
      ],
      expect.anything()
    )
    expect(models.Order.create).toHaveBeenCalledWith(
      expect.objectContaining({ total_amount: '800.00' }),
      expect.anything()
    )
  })
})

describe('stock on payment', () => {
  test("takes stock from the colour (guarded) and from the product total", async () => {
    models.OrderItem.findAll.mockResolvedValue([
      { product_id: 1, variant_id: 11, color_name: 'Navy', quantity: 2 },
    ])
    models.ProductVariant.update.mockResolvedValue([1])
    models.Product.update.mockResolvedValue([1])

    await decrementStockForOrder(50, 'tx')

    expect(models.ProductVariant.update).toHaveBeenCalledWith(
      { stock_quantity: { sql: 'stock_quantity - 2' } },
      expect.objectContaining({ where: expect.objectContaining({ variant_id: 11 }) })
    )
    expect(models.Product.update).toHaveBeenCalledWith(
      { stock_quantity: { sql: 'GREATEST(stock_quantity - 2, 0)' } },
      expect.objectContaining({ where: { product_id: 1 } })
    )
  })

  test('fails (so the payment webhook rolls back) when the colour sold out', async () => {
    models.OrderItem.findAll.mockResolvedValue([
      { product_id: 1, variant_id: 12, color_name: 'Red', quantity: 9 },
    ])
    models.ProductVariant.update.mockResolvedValue([0])
    await expect(decrementStockForOrder(50, 'tx')).rejects.toThrow(/Insufficient stock for Red/)
  })
})

describe('quotes with colours', () => {
  test('the chosen colour is saved on the quote line', async () => {
    models.QuoteRequest.create.mockResolvedValue({ quote_id: 7 })
    models.QuoteRequest.findByPk.mockResolvedValue({ quote_id: 7 })
    const res = await request(app).post('/api/quotes').send({
      popia_consent: true,
      name: 'Thandi', phone: '0821234567',
      items: [{ product_id: 1, variant_id: 12, quantity: 2 }],
    })
    expect(res.statusCode).toBe(201)
    expect(models.QuoteItem.bulkCreate).toHaveBeenCalledWith(
      [{ product_id: 1, variant_id: 12, color_name: 'Red', quantity: 2, quote_id: 7 }],
      expect.anything()
    )
  })

  test('a quote for a product with colours needs a colour', async () => {
    const res = await request(app).post('/api/quotes').send({
      popia_consent: true,
      name: 'Thandi', phone: '0821234567', items: [{ product_id: 1, quantity: 2 }],
    })
    expect(res.statusCode).toBe(400)
    expect(res.body.message).toBe('Please choose a colour for Velvet.')
  })
})

describe('inventory per colour', () => {
  const admin = { Authorization: `Bearer ${jwt.sign({ user_id: 99, role: 'admin' }, 'test-secret')}` }

  test('products with colours must say which colour', async () => {
    models.Product.findByPk.mockResolvedValue({ ...velvet, update: jest.fn(), reload: jest.fn() })
    const res = await request(app).patch('/api/admin/inventory/1').set(admin)
      .send({ stock_quantity: 10, reason: 'Recount' })
    expect(res.statusCode).toBe(400)
    expect(res.body.message).toMatch(/Choose which colour/)
  })

  test("adjusts that colour, recalculates the total and audits it", async () => {
    const navyRow = { ...navy, update: jest.fn() }
    models.ProductVariant.findAll
      .mockResolvedValueOnce([navyRow, red]) // colours of the product
      .mockResolvedValueOnce([{ stock_quantity: 10 }, { stock_quantity: 3 }]) // for the new total
    models.Product.findByPk.mockResolvedValue({ ...velvet, update: jest.fn(), reload: jest.fn() })
    models.InventoryAdjustment.create.mockImplementation(async (row) => row)

    const res = await request(app).patch('/api/admin/inventory/1').set(admin)
      .send({ stock_quantity: 10, reason: 'New shipment', variant_id: 11 })

    expect(res.statusCode).toBe(200)
    expect(navyRow.update).toHaveBeenCalledWith({ stock_quantity: 10 }, expect.anything())
    expect(models.Product.update).toHaveBeenCalledWith({ stock_quantity: 13 }, expect.anything())
    expect(models.InventoryAdjustment.create).toHaveBeenCalledWith(
      expect.objectContaining({ variant_id: 11, old_quantity: 5, new_quantity: 10, reason: '[Navy] New shipment' }),
      expect.anything()
    )
  })
})

describe('admin colour list', () => {
  test('validates names, duplicates, stock, colour codes and photo links', () => {
    expect(() => parseVariantsInput('[{"color_name":""}]')).toThrow(/needs a name/)
    expect(() => parseVariantsInput('[{"color_name":"Red"},{"color_name":"red"}]')).toThrow(/listed twice/)
    expect(() => parseVariantsInput('[{"color_name":"Red","stock_quantity":-1}]')).toThrow(/whole number/)
    expect(() => parseVariantsInput('[{"color_name":"Red","color_hex":"red"}]')).toThrow(/colour code/)
    expect(() => parseVariantsInput('[{"color_name":"Red","image_url":"http://x"}]')).toThrow(/https/)
    expect(parseVariantsInput(undefined)).toBeUndefined()
    expect(parseVariantsInput('[]')).toEqual([])
  })

  test('saving keeps, adds and deactivates colours, then totals the stock', async () => {
    const navyRow = { ...navy, is_active: true, update: jest.fn() }
    const redRow = { ...red, is_active: true, update: jest.fn() }
    models.ProductVariant.findAll
      .mockResolvedValueOnce([navyRow, redRow])
      .mockResolvedValueOnce([{ stock_quantity: 6 }, { stock_quantity: 4 }])
    models.ProductVariant.create.mockResolvedValue({ variant_id: 13 })

    const list = parseVariantsInput(JSON.stringify([
      { variant_id: 11, color_name: 'Navy Blue', stock_quantity: 6, color_hex: '#1f2a44' },
      { color_name: 'Green', stock_quantity: 4, upload: '0' },
    ]))
    await saveVariants({ product_id: 1 }, list, { 0: 'https://res.cloudinary.com/g.png' }, 'tx')

    expect(navyRow.update).toHaveBeenCalledWith(
      expect.objectContaining({ color_name: 'Navy Blue', stock_quantity: 6, is_active: true }), expect.anything()
    )
    expect(models.ProductVariant.create).toHaveBeenCalledWith(
      expect.objectContaining({ color_name: 'Green', image_url: 'https://res.cloudinary.com/g.png', product_id: 1 }),
      expect.anything()
    )
    expect(redRow.update).toHaveBeenCalledWith({ is_active: false }, expect.anything())
    expect(models.Product.update).toHaveBeenCalledWith({ stock_quantity: 10 }, expect.anything())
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
