// POPIA data-subject request API (public form + admin handling)
const request = require('supertest')

jest.mock('../models/index.cjs', () => ({
  sequelize: { transaction: jest.fn(async (fn) => fn('tx')) },
  User: {},
  Product: {},
  Category: {},
  QuoteRequest: { findAll: jest.fn() },
  QuoteItem: {},
  Order: { findAll: jest.fn() },
  OrderItem: {},
  OrderStatusHistory: {},
  InventoryAdjustment: {},
  PaymentTransaction: {},
  PrivacyRequest: { create: jest.fn(), findAll: jest.fn(), findByPk: jest.fn() },
}))

process.env.JWT_SECRET = 'unit-test-secret'

const jwt = require('jsonwebtoken')
const app = require('../app.cjs')
const models = require('../models/index.cjs')

const adminToken = jwt.sign({ user_id: 7, role: 'admin', email: 'a@test.local' }, process.env.JWT_SECRET)
const asAdmin = (req) => req.set('Authorization', `Bearer ${adminToken}`)

// Each visitor gets their own IP so the 5-per-hour limit does not interfere
let visitor = 0
const submit = (body, ip = `10.0.0.${++visitor}`) =>
  request(app).post('/api/privacy/requests').set('True-Client-IP', ip).send(body)

function storedRequest(fields = {}) {
  return {
    request_id: 12,
    request_type: 'deletion',
    email: 'thandi@example.com',
    status: 'New',
    admin_note: null,
    update: jest.fn(async function (changes) {
      Object.assign(this, changes)
      return this
    }),
    ...fields,
  }
}

beforeEach(() => jest.clearAllMocks())

describe('POST /api/privacy/requests (public)', () => {
  const valid = { request_type: 'access', name: 'Thandi Customer', email: 'Thandi@Example.com' }

  test('stores a valid request and returns a reference', async () => {
    models.PrivacyRequest.create.mockResolvedValue({ request_id: 7 })
    const res = await submit(valid)

    expect(res.status).toBe(201)
    expect(res.body.reference).toBe('PR-00007')
    expect(models.PrivacyRequest.create).toHaveBeenCalledWith({
      request_type: 'access',
      name: 'Thandi Customer',
      email: 'thandi@example.com',
      details: null,
      status: 'New',
    })
  })

  test.each([
    [{ ...valid, request_type: 'sell' }, /choose what/],
    [{ ...valid, name: 'T' }, /Name must be/],
    [{ ...valid, email: 'not-an-email' }, /email address/],
    [{ ...valid, request_type: 'correction' }, /what needs to be corrected/],
    [{ ...valid, details: 'x'.repeat(2001) }, /2000 characters/],
  ])('rejects invalid input %#', async (body, message) => {
    const res = await submit(body)
    expect(res.status).toBe(400)
    expect(res.body.message).toMatch(message)
    expect(models.PrivacyRequest.create).not.toHaveBeenCalled()
  })
})

test('limits one visitor to 5 requests an hour', async () => {
  models.PrivacyRequest.create.mockResolvedValue({ request_id: 1 })
  const body = { request_type: 'access', name: 'Spam Bot', email: 'bot@example.com' }
  for (let i = 0; i < 5; i += 1) {
    expect((await submit(body, '10.9.9.9')).status).toBe(201)
  }
  const blocked = await submit(body, '10.9.9.9')
  expect(blocked.status).toBe(429)
  expect(blocked.body.message).toMatch(/Too many requests/)
})

describe('admin privacy request endpoints', () => {
  test('require an admin login', async () => {
    const res = await request(app).get('/api/admin/privacy-requests')
    expect(res.status).toBe(401)
  })

  test('list requests with a reference, optionally by status', async () => {
    models.PrivacyRequest.findAll.mockResolvedValue([{ request_id: 3, toJSON: () => ({ request_id: 3, status: 'New' }) }])
    const res = await asAdmin(request(app).get('/api/admin/privacy-requests?status=New'))

    expect(res.status).toBe(200)
    expect(res.body.requests).toEqual([{ request_id: 3, status: 'New', reference: 'PR-00003' }])
    expect(models.PrivacyRequest.findAll).toHaveBeenCalledWith({ where: { status: 'New' }, order: [['created_at', 'DESC']] })
  })

  test('ignore an unknown status filter', async () => {
    models.PrivacyRequest.findAll.mockResolvedValue([])
    await asAdmin(request(app).get('/api/admin/privacy-requests?status=Hacked'))
    expect(models.PrivacyRequest.findAll).toHaveBeenCalledWith(expect.objectContaining({ where: {} }))
  })

  test('completing a request records who resolved it and when', async () => {
    const stored = storedRequest()
    models.PrivacyRequest.findByPk.mockResolvedValue(stored)
    const res = await asAdmin(request(app).patch('/api/admin/privacy-requests/12')).send({
      status: 'Completed',
      admin_note: 'Emailed copy',
    })

    expect(res.status).toBe(200)
    expect(stored.update).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'Completed', admin_note: 'Emailed copy', resolved_by_admin_id: 7, resolved_at: expect.any(Date) })
    )
  })

  test('reopening a request clears the resolution', async () => {
    const stored = storedRequest({ status: 'Completed' })
    models.PrivacyRequest.findByPk.mockResolvedValue(stored)
    await asAdmin(request(app).patch('/api/admin/privacy-requests/12')).send({ status: 'In progress' })
    expect(stored.update).toHaveBeenCalledWith(expect.objectContaining({ resolved_at: null, resolved_by_admin_id: null }))
  })

  test('reject a bad status, a long note and an unknown request', async () => {
    const bad = await asAdmin(request(app).patch('/api/admin/privacy-requests/12')).send({ status: 'Done' })
    expect(bad.status).toBe(400)
    const long = await asAdmin(request(app).patch('/api/admin/privacy-requests/12')).send({ status: 'New', admin_note: 'x'.repeat(501) })
    expect(long.status).toBe(400)
    models.PrivacyRequest.findByPk.mockResolvedValue(null)
    const missing = await asAdmin(request(app).patch('/api/admin/privacy-requests/99')).send({ status: 'New' })
    expect(missing.status).toBe(404)
  })

  test('export downloads everything held for the email as JSON', async () => {
    models.PrivacyRequest.findByPk.mockResolvedValue(storedRequest({ request_type: 'access' }))
    models.Order.findAll.mockResolvedValue([{ order_id: 1 }])
    models.QuoteRequest.findAll.mockResolvedValue([])
    models.PrivacyRequest.findAll.mockResolvedValue([])

    const res = await asAdmin(request(app).get('/api/admin/privacy-requests/12/export'))

    expect(res.status).toBe(200)
    expect(res.headers['content-disposition']).toMatch(/PR-00012-data\.json/)
    expect(res.body).toMatchObject({ email: 'thandi@example.com', orders: [{ order_id: 1 }], quotes: [] })
  })

  test('erase removes personal data and completes a deletion request', async () => {
    const stored = storedRequest()
    models.PrivacyRequest.findByPk.mockResolvedValue(stored)
    const quote = { update: jest.fn() }
    const recentOrder = { created_at: new Date().toISOString(), update: jest.fn() }
    models.QuoteRequest.findAll.mockResolvedValue([quote])
    models.Order.findAll.mockResolvedValue([recentOrder])

    const res = await asAdmin(request(app).post('/api/admin/privacy-requests/12/erase'))

    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ quotesAnonymised: 1, ordersAnonymised: 0, ordersRetained: 1 })
    expect(res.body.note).toMatch(/kept for the 5-year tax retention period/)
    expect(quote.update).toHaveBeenCalled()
    expect(recentOrder.update).not.toHaveBeenCalled()
    expect(stored.update).toHaveBeenCalledWith(expect.objectContaining({ status: 'Completed' }), { transaction: 'tx' })
  })

  test('erase is refused for an access request', async () => {
    models.PrivacyRequest.findByPk.mockResolvedValue(storedRequest({ request_type: 'access' }))
    const res = await asAdmin(request(app).post('/api/admin/privacy-requests/12/erase'))
    expect(res.status).toBe(400)
  })
})

// References
//
// Title: supertest
// Author: Forward Email (ladjs) and contributors
// Date: (N/A)
// Version: 7.2.2
// Availability: https://github.com/forwardemail/supertest
