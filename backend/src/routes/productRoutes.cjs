const express = require('express')

const upload = require('../middleware/upload.cjs')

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
router.post('/', upload.single('image'), createProduct)
router.put('/:id', updateProduct)
router.delete('/:id', deleteProduct)

module.exports = router