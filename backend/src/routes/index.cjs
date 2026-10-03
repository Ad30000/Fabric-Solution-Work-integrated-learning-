const express = require('express')
const productRoutes = require('./productRoutes.cjs')
const authRoutes = require('./authRoutes.cjs')
const orderRoutes = require('./orderRoutes.cjs')
const adminRoutes = require('./adminRoutes.cjs')

const authRoutes = require('./auth.cjs')
const productRoutes = require('./products.cjs')
const quoteRoutes = require('./quotes.cjs')
const orderRoutes = require('./orders.cjs')
const adminRoutes = require('./admin.cjs')

const router = express.Router()

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'kzn-fasteners-api' })
})

router.use('/auth', authRoutes)
router.use('/products', productRoutes)
router.use('/quotes', quoteRoutes)
router.use('/orders', orderRoutes)
router.use('/admin', adminRoutes)

module.exports = router
