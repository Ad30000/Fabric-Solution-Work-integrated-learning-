const { Category } = require('../models/index.cjs')

// GET /api/categories - used by the admin product form
const listCategories = async (req, res, next) => {
  try {
    const categories = await Category.findAll({
      attributes: ['category_id', 'name', 'slug'],
      order: [['name', 'ASC']],
    })
    res.json(categories)
  } catch (error) {
    next(error)
  }
}

module.exports = { listCategories }
