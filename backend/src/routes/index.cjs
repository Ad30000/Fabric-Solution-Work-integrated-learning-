const express = require('express')
const productRoutes = require('./productRoutes.cjs')
const authRoutes = require('./authRoutes.cjs')
const orderRoutes = require('./orderRoutes.cjs')
const adminRoutes = require('./adminRoutes.cjs')
const quoteRoutes = require('./quoteRoutes.cjs')

const router = express.Router()

router.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'kzn-fasteners-api' })
})

router.use('/products', productRoutes)
router.use('/auth', authRoutes)
router.use('/admin', adminRoutes)
router.use('/quotes', quoteRoutes)
router.use('/', orderRoutes)

module.exports = router