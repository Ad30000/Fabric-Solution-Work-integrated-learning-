const express = require('express')
const { login, me } = require('../controllers/authController.cjs')
const {
  listOrders,
  updateOrderStatus,
  getOrder,
} = require('../controllers/adminOrderController.cjs')

const router = express.Router()

router.post('/login', login)
router.get('/me', me)

// Orders
router.get('/orders', listOrders)             // GET /api/admin/orders
router.get('/orders/:id', getOrder)           // GET /api/admin/orders/:id
router.patch('/orders/:id/status', updateOrderStatus)

module.exports = router