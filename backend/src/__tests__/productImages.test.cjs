// Admin product form: images can be uploaded (Cloudinary) or pasted as a
// link, and multipart form values are converted back to real types.
const request = require('supertest')
const jwt = require('jsonwebtoken')

process.env.JWT_SECRET = 'test-secret'

jest.mock('../models/index.cjs', () => ({
  sequelize: { transaction: jest.fn() },
  User: {},
  Product: { create: jest.fn(), findByPk: jest.fn(), findAll: jest.fn() },
  Category: { findAll: jest.fn() },
  QuoteRequest: {},
  QuoteItem: {},
  Order: {},
  OrderItem: {},
  OrderStatusHistory: {},
  InventoryAdjustment: {},
  PaymentTransaction: {},
}))
jest.mock('../services/cloudinaryService.cjs', () => ({
  uploadImage: jest.fn(),
  cloudinaryConfigured: jest.fn(() => true),
}))

const app = require('../app.cjs')
const { Product, Category } = require('../models/index.cjs')
const { uploadImage } = require('../services/cloudinaryService.cjs')

const adminToken = jwt.sign({ user_id: 1, role: 'admin', email: 'a@b.c' }, 'test-secret')
const auth = { Authorization: `Bearer ${adminToken}` }
const PNG = Buffer.from('89504e470d0a1a0a', 'hex')

beforeEach(() => {
  jest.clearAllMocks()
  Product.create.mockImplementation(async (data) => ({ product_id: 9, ...data }))
})

test('a new product keeps a pasted https image link', async () => {
  const res = await request(app)
    .post('/api/products')
    .set(auth)
    .send({ name: 'Linen Fabric', price: 120, image_url: 'https://example.com/linen.jpg', category_id: 1 })

  expect(res.statusCode).toBe(201)
  expect(Product.create).toHaveBeenCalledWith(
    expect.objectContaining({ image_url: 'https://example.com/linen.jpg', category_id: 1 })
  )
  expect(uploadImage).not.toHaveBeenCalled()
})

test('an uploaded image goes to Cloudinary and form values are converted', async () => {
  uploadImage.mockResolvedValue({ url: 'https://res.cloudinary.com/demo/linen.png' })

  const res = await request(app)
    .post('/api/products')
    .set(auth)
    .field('name', 'Linen Fabric')
    .field('price', '120.50')
    .field('sale_price', '0')
    .field('on_sale', 'false')
    .field('featured', 'true')
    .field('category_id', '2')
    .field('stock_quantity', '15')
    .attach('image', PNG, { filename: 'linen.png', contentType: 'image/png' })

  expect(res.statusCode).toBe(201)
  expect(uploadImage).toHaveBeenCalled()
  expect(Product.create).toHaveBeenCalledWith(
    expect.objectContaining({
      image_url: 'https://res.cloudinary.com/demo/linen.png',
      price: 120.5,
      sale_price: null,
      on_sale: false,
      featured: true,
      category_id: 2,
      stock_quantity: 15,
    })
  )
})

test('editing a product can replace its image with an upload', async () => {
  uploadImage.mockResolvedValue({ url: 'https://res.cloudinary.com/demo/new.png' })
  const product = { product_id: 9, is_active: true, image_url: 'https://old', save: jest.fn() }
  Product.findByPk.mockResolvedValue(product)

  const res = await request(app)
    .put('/api/products/9')
    .set(auth)
    .field('name', 'Linen Fabric')
    .field('on_sale', 'true')
    .attach('image', PNG, { filename: 'new.png', contentType: 'image/png' })

  expect(res.statusCode).toBe(200)
  expect(product.image_url).toBe('https://res.cloudinary.com/demo/new.png')
  expect(product.on_sale).toBe(true)
  expect(product.save).toHaveBeenCalled()
})

test('a clear message comes back when uploads are not set up', async () => {
  const err = Object.assign(new Error('Image uploads are not set up yet.'), { status: 503, expose: true })
  uploadImage.mockRejectedValue(err)

  const res = await request(app)
    .post('/api/products')
    .set(auth)
    .field('name', 'Linen Fabric')
    .field('price', '10')
    .attach('image', PNG, { filename: 'a.png', contentType: 'image/png' })

  expect(res.statusCode).toBe(503)
  expect(res.body.message).toMatch(/not set up/)
})

test('rejects non-image files and http (insecure) links', async () => {
  const pdf = await request(app)
    .post('/api/products')
    .set(auth)
    .field('name', 'Linen Fabric')
    .field('price', '10')
    .attach('image', Buffer.from('%PDF'), { filename: 'a.pdf', contentType: 'application/pdf' })
  expect(pdf.statusCode).toBe(400)

  const http = await request(app)
    .post('/api/products')
    .set(auth)
    .send({ name: 'Linen Fabric', price: 10, image_url: 'http://example.com/a.jpg' })
  expect(http.statusCode).toBe(400)
})

test('GET /api/categories lists categories for the form', async () => {
  Category.findAll.mockResolvedValue([{ category_id: 1, name: 'Fabrics', slug: 'fabrics' }])
  const res = await request(app).get('/api/categories')
  expect(res.statusCode).toBe(200)
  expect(res.body[0].name).toBe('Fabrics')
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
//
// Title: Multer: Node.js middleware for handling multipart/form-data
// Author: Express.js (expressjs/multer contributors)
// Date: (N/A)
// Version: 2.4.0
// Availability: https://github.com/expressjs/multer
