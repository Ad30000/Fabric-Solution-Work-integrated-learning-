// "On Sale" products are charged their sale price at checkout (the shop
// already shows it); an invalid sale price falls back to the normal price.
const request = require('supertest')

jest.mock('../models/index.cjs', () => {
  const sequelize = { transaction: jest.fn(async (fn) => fn('tx')) }
  return {
    sequelize, User: {}, Category: {}, ProductVariant: undefined,
    Product: { findAll: jest.fn() },
    Order: { create: jest.fn(), sequelize },
    OrderItem: { bulkCreate: jest.fn() },
    OrderStatusHistory: { create: jest.fn() },
    QuoteRequest: {}, QuoteItem: {}, InventoryAdjustment: {}, PaymentTransaction: {},
  }
})
jest.mock('../services/yocoService.cjs', () => ({
  createCheckout: jest.fn(async () => ({ checkoutId: 'ch', redirectUrl: 'https://pay' })),
}))

const app = require('../app.cjs')
const models = require('../models/index.cjs')
const { createCheckout } = require('../services/yocoService.cjs')
const { effectivePrice } = require('../services/pricing.cjs')

beforeEach(() => {
  jest.clearAllMocks()
  models.Order.create.mockImplementation(async (d) => ({ order_id: 1, ...d, save: jest.fn() }))
})

test('checkout charges the sale price of an On Sale product', async () => {
  models.Product.findAll.mockResolvedValue([
    { product_id: 1, name: 'Velvet', price: '299.99', sale_price: '249.99', on_sale: true, stock_quantity: 10, is_active: true },
    { product_id: 2, name: 'Staples', price: '50.00', sale_price: null, on_sale: false, stock_quantity: 10, is_active: true },
  ])
  const res = await request(app).post('/api/orders').send({
    popia_consent: true,
    items: [{ product_id: 1, quantity: 2 }, { product_id: 2, quantity: 1 }],
    delivery_address: '1 Road',
    customer: { fullName: 'T', email: 't@x.co', phone: '082' },
  })
  expect(res.statusCode).toBe(201)
  expect(models.OrderItem.bulkCreate).toHaveBeenCalledWith(
    [
      expect.objectContaining({ product_id: 1, unit_price: 249.99 }),
      expect.objectContaining({ product_id: 2, unit_price: 50 }),
    ],
    expect.anything()
  )
  expect(createCheckout).toHaveBeenCalledWith(expect.objectContaining({ amountInCents: 54998 }))
})

test('the sale price is only used when it is valid', () => {
  expect(effectivePrice({ price: '100', sale_price: '80', on_sale: true })).toBe(80)
  expect(effectivePrice({ price: '100', sale_price: '80', on_sale: false })).toBe(100) // not ticked
  expect(effectivePrice({ price: '100', sale_price: null, on_sale: true })).toBe(100) // no sale price
  expect(effectivePrice({ price: '100', sale_price: '0.00', on_sale: true })).toBe(100) // zero
  expect(effectivePrice({ price: '100', sale_price: '120', on_sale: true })).toBe(100) // higher than price
})
