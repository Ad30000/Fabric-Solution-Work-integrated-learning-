const request = require('supertest')

jest.mock('../models/index.cjs', () => ({
  Product: { findAll: jest.fn() },
}))

const app = require('../app.cjs')
const { Product } = require('../models/index.cjs')

describe('GET /api/sitemap.xml', () => {
  const OLD_ENV = process.env
  beforeEach(() => {
    process.env = { ...OLD_ENV, FRONTEND_URL: 'https://kzn-fasteners.onrender.com/' }
    Product.findAll.mockResolvedValue([{ product_id: 3 }, { product_id: 7 }])
  })
  afterAll(() => {
    process.env = OLD_ENV
  })

  test('lists public pages and every active product, as XML', async () => {
    const res = await request(app).get('/api/sitemap.xml')

    expect(res.statusCode).toBe(200)
    expect(res.headers['content-type']).toMatch(/application\/xml/)
    expect(res.text).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>/)
    for (const path of ['/', '/products', '/quote', '/track-order', '/terms', '/privacy', '/privacy/request', '/sitemap', '/products/3', '/products/7']) {
      expect(res.text).toContain(`<loc>https://kzn-fasteners.onrender.com${path}</loc>`)
    }
    expect(Product.findAll).toHaveBeenCalledWith(
      expect.objectContaining({ where: { is_active: true } })
    )
  })

  test('never lists private pages', async () => {
    const res = await request(app).get('/api/sitemap.xml')
    expect(res.text).not.toMatch(/\/admin|\/cart|\/checkout/)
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
// Title: sitemaps.org - Protocol
// Author: sitemaps.org
// Date: 21 November 2016
// Version: Sitemap protocol 0.9
// Availability: https://www.sitemaps.org/protocol.html
