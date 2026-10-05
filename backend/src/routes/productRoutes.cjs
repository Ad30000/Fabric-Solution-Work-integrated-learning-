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
  upload.single('image'),
  validateProductPayload,
  createProduct
)

router.put(
  '/:id',
  authenticate,
  requireAdmin,
  validateProductId,
  upload.single('image'),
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
