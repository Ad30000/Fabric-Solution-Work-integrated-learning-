const express = require('express')
const productRoutes = require('./productRoutes.cjs')
const authRoutes = require('./authRoutes.cjs')

const router = express.Router()

router.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'kzn-fasteners-api' })
})

router.use('/products', productRoutes)
router.use('/auth', authRoutes)
router.use('/admin', require('./adminRoutes.cjs'))
router.use("/", require('./orderRoutes.cjs'))

module.exports = router