const express = require('express')

const upload = require('../middleware/upload.cjs')
const { authenticate } = require('../middleware/auth.cjs')
const { requireAdmin } = require('../middleware/role.cjs')
const {
  validateProductId,
  validateProductQuery,
  validateProductPayload,
} = require('../middleware/validation.cjs')

const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController.cjs')

const router = express.Router()

router.get('/', validateProductQuery, getProducts)
router.get('/:id', validateProductId, getProductById)

router.post(
  '/',
  authenticate,
  requireAdmin,
  upload.any(),
  validateProductPayload,
  createProduct
)

router.put(
  '/:id',
  authenticate,
  requireAdmin,
  validateProductId,
  upload.any(),
  validateProductPayload,
  updateProduct
)

router.delete(
  '/:id',
  authenticate,
  requireAdmin,
  validateProductId,
  deleteProduct
)

module.exports = router

// References (Sprint 4 updates)
//
// Title: Multer: Node.js middleware for handling multipart/form-data
// Author: Express.js (expressjs/multer contributors)
// Date: (N/A)
// Version: 2.4.0
// Availability: https://github.com/expressjs/multer
