const express = require('express')

const upload = require('../middleware/upload.cjs')
const { authenticate } = require('../middleware/auth.cjs')
const { requireAdmin } = require('../middleware/role.cjs')

const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController.cjs')

const router = express.Router()

router.get('/', getProducts)
router.get('/:id', getProductById)

router.post(
  '/',
  authenticate,
  requireAdmin,
  upload.single('image'),
  createProduct
)

router.put(
  '/:id',
  authenticate,
  requireAdmin,
  updateProduct
)

router.delete(
  '/:id',
  authenticate,
  requireAdmin,
  deleteProduct
)

module.exports = router