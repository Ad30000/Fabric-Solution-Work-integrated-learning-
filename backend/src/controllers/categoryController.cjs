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

// References (Sprint 4 updates)
//
// Title: Model Querying - Basics | Sequelize
// Author: Sequelize
// Date: (N/A)
// Version: Sequelize 6.37.8
// Availability: https://sequelize.org/docs/v6/core-concepts/model-querying-basics/
