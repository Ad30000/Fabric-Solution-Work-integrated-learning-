const express = require('express')
const { Product, Category } = require('../models/index.cjs')

const router = express.Router()

router.get('/', async (_req, res, next) => {
  try {
    const products = await Product.findAll({
      where: { is_active: true },
      include: [{ model: Category, attributes: ['category_id', 'name', 'slug'] }],
      order: [['name', 'ASC']],
    })
    res.json({ products })
  } catch (error) {
    next(error)
  }
})

router.get('/:id', async (req, res, next) => {
  try {
    const product = await Product.findOne({
      where: { product_id: req.params.id, is_active: true },
      include: [{ model: Category, attributes: ['category_id', 'name', 'slug'] }],
    })
    if (!product) return res.status(404).json({ message: 'Product not found.' })
    return res.json({ product })
  } catch (error) {
    return next(error)
  }
})

module.exports = router
