// Guards against a branch silently reverting earlier sprints.
// (Sprint 4 was first built on an older copy and un-mounted the Sprint 2-3
// routes; these checks fail fast in CI if that ever happens again.)
const request = require('supertest')

process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = 'test-secret'

const app = require('../app.cjs')

describe('Release regression: every sprint is still wired up', () => {
  test.each([
    ['get', '/api/admin/orders'], // Sprint 2 admin orders
    ['get', '/api/admin/stats'],
    ['get', '/api/admin/quotes'], // Sprint 3 admin
    ['get', '/api/admin/inventory'],
    ['get', '/api/admin/payments/reconciliation'],
  ])('%s %s is mounted and requires an admin login', async (method, url) => {
    const res = await request(app)[method](url)
    expect(res.statusCode).toBe(401)
  })

  test('admin session endpoints exist (used by the admin UI)', async () => {
    expect((await request(app).get('/api/admin/me')).statusCode).toBe(401)
    expect((await request(app).post('/api/admin/logout')).statusCode).toBe(200)
  })

  test('public Sprint 3 endpoints are mounted (validation, not 404)', async () => {
    const quote = await request(app).post('/api/quotes').send({})
    expect(quote.statusCode).toBe(400)

    // Tracking needs order number + email; a bad request fails validation
    const tracking = await request(app).post('/api/orders/track').send({ order: 'x' })
    expect(tracking.statusCode).toBe(400)
  })

  test('Yoco webhook receives the raw body and rejects unsigned calls', async () => {
    const res = await request(app)
      .post('/api/webhooks/yoco')
      .set('Content-Type', 'application/json')
      .send('{"type":"payment.succeeded"}')
    expect(res.statusCode).toBe(401)
    expect(res.body.message).toBe('Missing signature')
  })

  test('checkout endpoint is mounted', async () => {
    const res = await request(app).post('/api/orders').send({ items: [] })
    expect(res.statusCode).toBe(400)
    expect(res.body.message).toBe('Cart is empty')
  })
})

describe('Sprint 4 hardening', () => {
  test('admin login requires an email and an 8+ character password', async () => {
    const res = await request(app).post('/api/admin/login').send({ password: 'admin123' })
    expect(res.statusCode).toBe(400)
    expect(res.body.message).toMatch(/valid email/i)
  })

  test('CORS allows the configured frontend origin only', async () => {
    const allowed = await request(app).get('/api/health').set('Origin', 'http://localhost:5173')
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173')

    const blocked = await request(app).get('/api/health').set('Origin', 'https://evil.example')
    expect(blocked.statusCode).toBe(200)
    expect(blocked.headers['access-control-allow-origin']).toBeUndefined()
  })

  test('request bodies over 100 KB are rejected', async () => {
    const res = await request(app)
      .post('/api/quotes')
      .send({ name: 'x', message: 'a'.repeat(150 * 1024) })
    expect(res.statusCode).toBe(413)
    expect(res.body.stack).toBeUndefined()
  })
})

// References (Sprint 4 updates)
//
// Title: supertest
// Author: Forward Email (ladjs) and contributors
// Date: (N/A)
// Version: 7.2.2
// Availability: https://github.com/forwardemail/supertest
