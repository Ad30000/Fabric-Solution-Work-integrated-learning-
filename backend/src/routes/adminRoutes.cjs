const express = require('express')
const { login, logout, me } = require('../controllers/authController.cjs')
const { adminLoginRateLimiter } = require('../middleware/loginRateLimiter.cjs')
const { authenticate } = require('../middleware/auth.cjs')
const { requireAdmin } = require('../middleware/role.cjs')
const {
  listOrders,
  updateOrderStatus,
  getOrder,
  getStats,
} = require('../controllers/adminOrderController.cjs')
const {
  listQuotes,
  priceQuote,
  markQuoteSent,
  convertQuote,
} = require('../controllers/quoteController.cjs')
const {
  listInventory,
  adjustStock,
  getInventoryAudit,
} = require('../controllers/inventoryController.cjs')
const { getReconciliation } = require('../controllers/paymentController.cjs')
const {
  listPrivacyRequests,
  updatePrivacyRequest,
  exportPrivacyData,
  erasePrivacyData,
} = require('../controllers/privacyController.cjs')

const router = express.Router()

// ---- Public admin auth endpoints ----
// The frontend logs in via /api/admin/login, so the Sprint 1
// 5-attempts-per-15-minutes limiter must sit on this route too.
router.post('/login', adminLoginRateLimiter, login)
router.post('/logout', logout)
router.get('/me', me)

// ---- Everything below requires an admin JWT (cookie or Bearer) ----
router.use(authenticate, requireAdmin)

// Dashboard
router.get('/stats', getStats) // GET /api/admin/stats

// Orders (Sprint 2)
router.get('/orders', listOrders) // GET /api/admin/orders
router.get('/orders/:id', getOrder) // GET /api/admin/orders/:id
router.patch('/orders/:id/status', updateOrderStatus)

// Quotes (Sprint 3)
router.get('/quotes', listQuotes)
router.patch('/quotes/:id/price', priceQuote)
router.patch('/quotes/:id/sent', markQuoteSent)
router.post('/quotes/:id/convert', convertQuote)

// Inventory (Sprint 3)
router.get('/inventory', listInventory)
router.patch('/inventory/:productId', adjustStock)
router.get('/inventory/:productId/audit', getInventoryAudit)

// Payments (Sprint 3)
router.get('/payments/reconciliation', getReconciliation)

// POPIA data-subject requests
router.get('/privacy-requests', listPrivacyRequests)
router.patch('/privacy-requests/:id', updatePrivacyRequest)
router.get('/privacy-requests/:id/export', exportPrivacyData)
router.post('/privacy-requests/:id/erase', erasePrivacyData)

module.exports = router
