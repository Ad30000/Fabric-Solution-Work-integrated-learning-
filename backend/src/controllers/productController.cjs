const { Op } = require('sequelize')
const { Product, Category } = require('../models/index.cjs')
const { uploadImage } = require('../services/cloudinaryService.cjs')

//Adam. E,(N/A)
// GET /api/products
const getProducts = async (req, res, next) => {
  try {
    const {
      search,
      category_id,
      material_type,
      min_price,
      max_price,
    } = req.query

    const where = {
      is_active: true,
    }
    
    // Sequelize,(N/A)
    // Keyword search
    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } },
        { material_type: { [Op.like]: `%${search}%` } },
      ]
    }

    // Category filter
    if (category_id) {
      where.category_id = category_id
    }

    // Material filter
    if (material_type) {
      where.material_type = {
        [Op.like]: `%${material_type}%`,
      }
    }

    // Price range
    if (min_price || max_price) {
      where.price = {}

      if (min_price) {
        where.price[Op.gte] = min_price
      }

      if (max_price) {
        where.price[Op.lte] = max_price
      }
    }

    const products = await Product.findAll({
      where,
      include: [
        {
          model: Category,
          attributes: ['category_id', 'name'],
        },
      ],
      order: [['product_id', 'ASC']],
    })

    res.json(products)
  } catch (error) {
    next(error)
  }
}

// GET /api/products/:id
const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findOne({
      where: {
        product_id: req.params.id,
        is_active: true,
      },
      include: [
        {
          model: Category,
          attributes: ['category_id', 'name'],
        },
      ],
    })

    if (!product) {
      return res.status(404).json({
        message: 'Product not found',
      })
    }

    res.json(product)
  } catch (error) {
    next(error)
  }
}

// POST /api/products
const createProduct = async (req, res, next) => {
  try {
    const {
  name,
  description,
  price,
  sale_price,
  on_sale,
  featured,
  category_id,
  material_type,
  stock_quantity,
} = req.body

    if (!name || price === undefined) {
      return res.status(400).json({
        message: 'Name and price are required',
      })
    }

    let image_url = null

    if (req.file) {
      const uploadedImage = await uploadImage(req.file.buffer)
      image_url = uploadedImage.url
    }

    const product = await Product.create({
  name,
  description,
  price,
  sale_price,
  on_sale,
  featured,
  category_id,
  material_type,
  stock_quantity,
  image_url,
  is_active: true,
})

    res.status(201).json(product)
  } catch (error) {
    next(error)
  }
}

// PUT /api/products/:id
const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findByPk(req.params.id)

    if (!product || !product.is_active) {
      return res.status(404).json({
        message: 'Product not found',
      })
    }

    const allowedFields = [
  'name',
  'description',
  'price',
  'sale_price',
  'on_sale',
  'featured',
  'category_id',
  'material_type',
  'stock_quantity',
  'image_url',
]

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        product[field] = req.body[field]
      }
    })

    await product.save()

    res.json(product)
  } catch (error) {
    next(error)
  }
}

// DELETE /api/products/:id
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByPk(req.params.id)

    if (!product || !product.is_active) {
      return res.status(404).json({
        message: 'Product not found',
      })
    }

    // Soft delete
    product.is_active = false
    await product.save()

    res.json({
      message: 'Product deleted successfully',
    })
  } catch (error) {
    next(error)
  }
}

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
}

// Title: Hello-INSY7314
// Author: Adam. E
// Date: (N/A)
// Version: 1
// Availability: https://github.com/INSY7314-2026-EMDBN/Hello-INSY7314.git

// Title: Model Querying - Basics
// Author: Sequelize
// Date: (N/A)
// Version: 1
// Availability: https://sequelize.org/docs/v6/core-concepts/model-querying-basics/ 