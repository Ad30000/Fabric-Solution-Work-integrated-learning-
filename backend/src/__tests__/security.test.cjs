const request = require('supertest')

process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = 'test-secret'

const app = require('../app.cjs')

describe('Sprint 4 security and validation', () => {
  it('returns security headers', async () => {
    const res = await request(app).get('/api/health')

    expect(res.statusCode).toBe(200)
    expect(res.headers['x-content-type-options']).toBe('nosniff')
    expect(res.headers['x-frame-options']).toBeDefined()
  })

  it('rejects an invalid product id before reaching the controller', async () => {
    const res = await request(app).get('/api/products/not-an-id')

    expect(res.statusCode).toBe(400)
    expect(res.body.message).toMatch(/positive integer/i)
  })

  it('rejects invalid numeric catalogue filters', async () => {
    const res = await request(app).get('/api/products?min_price=-10')

    expect(res.statusCode).toBe(400)
    expect(res.body.message).toMatch(/non-negative/i)
  })

  it('requires authentication for product administration', async () => {
    const res = await request(app)
      .post('/api/products')
      .send({ name: 'Test Product', price: 10 })

    expect(res.statusCode).toBe(401)
  })

  it('returns a generic 404 response without a production stack', async () => {
    const res = await request(app).get('/api/does-not-exist')

    expect(res.statusCode).toBe(404)
    expect(res.body.message).toMatch(/not found/i)
    expect(res.body.stack).toBeUndefined()
  })
})
