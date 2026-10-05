const request = require('supertest')

jest.mock('../models/index.cjs', () => ({
  User: { findOne: jest.fn(), findByPk: jest.fn() },
}))

process.env.JWT_SECRET = 'unit-test-secret'

const app = require('../app.cjs')
const { User } = require('../models/index.cjs')

const login = (email) =>
  request(app).post('/api/admin/login').send({ email, password: 'wrong-password' })

describe('Admin login lockout is per account (proxy-safe)', () => {
  beforeEach(() => User.findOne.mockResolvedValue(null))

  test('5 failures lock that account only; other admins can still log in', async () => {
    for (let i = 0; i < 5; i += 1) {
      expect((await login('target@kzn.test')).status).toBe(401)
    }
    expect((await login('target@kzn.test')).status).toBe(429)

    // Same IP (everything behind one proxy), different account: not locked
    expect((await login('other.admin@kzn.test')).status).toBe(401)
  })

  test('uses the real client IP header from Cloudflare when present', async () => {
    for (let i = 0; i < 5; i += 1) {
      await login('ip.test@kzn.test').set('True-Client-IP', '203.0.113.10')
    }
    const sameIp = await login('ip.test@kzn.test').set('True-Client-IP', '203.0.113.10')
    const otherIp = await login('ip.test@kzn.test').set('True-Client-IP', '198.51.100.20')
    expect(sameIp.status).toBe(429)
    expect(otherIp.status).toBe(401)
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
// Title: Configuration (keyGenerator, ipKeyGenerator)
// Author: express-rate-limit
// Date: (N/A)
// Version: 8.7.0
// Availability: https://express-rate-limit.mintlify.app/reference/configuration
