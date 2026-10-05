const { Op } = require('sequelize')
const { Product, Category } = require('../models/index.cjs')
const { uploadImage } = require('../services/cloudinaryService.cjs')

// Forms send multipart/form-data (so an image file can be attached), which
// turns every value into a string - convert them back before saving.
const toBool = (value) => value === true || value === 'true' || value === '1' || value === 'on'
const toNumberOrNull = (value) =>
  value === undefined || value === null || value === '' ? null : Number(value)
const toIntOrNull = (value) =>
  value === undefined || value === null || value === '' ? null : Number.parseInt(value, 10)

// The image is either an uploaded file (stored on Cloudinary) or a pasted link
async function resolveImageUrl(req) {
  if (req.file) {
    const uploaded = await uploadImage(req.file.buffer)
    return uploaded.url
  }
  if (typeof req.body.image_url === 'string') {
    return req.body.image_url.trim() || null
  }
  return undefined // not sent: leave as is
}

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
    const { name, description, price, material_type } = req.body

    if (!name || price === undefined || price === '') {
      return res.status(400).json({
        message: 'Name and price are required',
      })
    }

    const image_url = (await resolveImageUrl(req)) ?? null
    const salePrice = toNumberOrNull(req.body.sale_price)

    const product = await Product.create({
      name: String(name).trim(),
      description,
      price: Number(price),
      sale_price: salePrice && salePrice > 0 ? salePrice : null,
      on_sale: toBool(req.body.on_sale),
      featured: toBool(req.body.featured),
      category_id: toIntOrNull(req.body.category_id),
      material_type: material_type || null,
      stock_quantity: toIntOrNull(req.body.stock_quantity) ?? 0,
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
      if (req.body[field] === undefined || field === 'image_url') return
      const value = req.body[field]
      if (field === 'on_sale' || field === 'featured') product[field] = toBool(value)
      else if (field === 'category_id' || field === 'stock_quantity') product[field] = toIntOrNull(value)
      else if (field === 'price') product[field] = Number(value)
      else if (field === 'sale_price') {
        const sale = toNumberOrNull(value)
        product[field] = sale && sale > 0 ? sale : null
      } else product[field] = value
    })

    const image_url = await resolveImageUrl(req)
    if (image_url !== undefined) product.image_url = image_url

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