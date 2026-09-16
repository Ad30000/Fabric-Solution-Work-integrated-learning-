const express = require('express')
const productRoutes = require('./productRoutes.cjs')

const router = express.Router()

router.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'kzn-fasteners-api' })
})

router.use('/products', productRoutes)

module.exports = router