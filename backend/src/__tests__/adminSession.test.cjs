// Admin sessions renew while the admin is active (GET /api/admin/me re-issues
// the 1-hour cookie) and a missing/expired session is refused.
const request = require('supertest')
const jwt = require('jsonwebtoken')

process.env.JWT_SECRET = 'test-secret'

jest.mock('../models/index.cjs', () => ({
  sequelize: { transaction: jest.fn() },
  User: { findByPk: jest.fn(), findOne: jest.fn() },
  Product: {}, Category: {}, ProductVariant: {}, QuoteRequest: {}, QuoteItem: {},
  Order: {}, OrderItem: {}, OrderStatusHistory: {}, InventoryAdjustment: {}, PaymentTransaction: {},
}))

const app = require('../app.cjs')
const { User } = require('../models/index.cjs')

const admin = { user_id: 7, name: 'Admin', email: 'admin@example.com', role: 'admin' }
const cookieFor = (payload, options) => `token=${jwt.sign(payload, 'test-secret', options)}`

test('an active admin session is renewed with a fresh 1-hour cookie', async () => {
  User.findByPk.mockResolvedValue(admin)
  const res = await request(app)
    .get('/api/admin/me')
    .set('Cookie', cookieFor({ user_id: 7, role: 'admin', email: admin.email }, { expiresIn: '5m' }))

  expect(res.statusCode).toBe(200)
  const setCookie = (res.headers['set-cookie'] || []).join(';')
  expect(setCookie).toMatch(/token=/)
  expect(setCookie).toMatch(/HttpOnly/i)
  expect(setCookie).toMatch(/SameSite=Strict/i)
  expect(setCookie).toMatch(/Max-Age=3600/)
})

test('an expired session is refused and not renewed', async () => {
  const res = await request(app)
    .get('/api/admin/me')
    .set('Cookie', cookieFor({ user_id: 7, role: 'admin' }, { expiresIn: -10 }))
  expect(res.statusCode).toBe(401)
  expect(res.headers['set-cookie']).toBeUndefined()
})

test('saving a product without a session says "Authentication required"', async () => {
  const res = await request(app).post('/api/products').field('name', 'Velvet').field('price', '10')
  expect(res.statusCode).toBe(401)
  expect(res.body.message).toBe('Authentication required')
})
