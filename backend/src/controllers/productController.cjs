const { Op } = require('sequelize')
const { Product, Category, ProductVariant } = require('../models/index.cjs')
const { uploadImage } = require('../services/cloudinaryService.cjs')
const {
  parseVariantsInput,
  saveVariants,
  ACTIVE_VARIANTS_INCLUDE,
} = require('../services/variantService.cjs')

// Forms send multipart/form-data (so an image file can be attached), which
// turns every value into a string - convert them back before saving.
const toBool = (value) => value === true || value === 'true' || value === '1' || value === 'on'
const toNumberOrNull = (value) =>
  value === undefined || value === null || value === '' ? null : Number(value)
const toIntOrNull = (value) =>
  value === undefined || value === null || value === '' ? null : Number.parseInt(value, 10)

// The image is either an uploaded file (stored on Cloudinary) or a pasted link
function mainImageFile(req) {
  if (req.file) return req.file
  return (req.files || []).find((file) => file.fieldname === 'image') || null
}

async function resolveImageUrl(req) {
  const file = mainImageFile(req)
  if (file) {
    const uploaded = await uploadImage(file.buffer)
    return uploaded.url
  }
  if (typeof req.body.image_url === 'string') {
    return req.body.image_url.trim() || null
  }
  return undefined // not sent: leave as is
}

// Colour photos arrive as files named "variant_image_<key>"; upload them
// and return { key: url } so saveVariants can attach them
async function uploadVariantImages(req) {
  const urls = {}
  for (const file of req.files || []) {
    const match = /^variant_image_(\w{1,20})$/.exec(file.fieldname)
    if (match) urls[match[1]] = (await uploadImage(file.buffer)).url
  }
  return urls
}

// Save the product's colours (if the form sent them) and return the product
// with its colours included
async function applyVariants(req, product) {
  const variants = parseVariantsInput(req.body.variants)
  if (variants !== undefined) {
    const uploadedUrls = await uploadVariantImages(req)
    await Product.sequelize.transaction((t) => saveVariants(product, variants, uploadedUrls, t))
  }
  return Product.findByPk(product.product_id, {
    include: [ACTIVE_VARIANTS_INCLUDE()],
    order: [[{ model: ProductVariant, as: 'variants' }, 'sort_order', 'ASC']],
  })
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
        ACTIVE_VARIANTS_INCLUDE(),
      ],
      order: [
        ['product_id', 'ASC'],
        [{ model: ProductVariant, as: 'variants' }, 'sort_order', 'ASC'],
      ],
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
        ACTIVE_VARIANTS_INCLUDE(),
      ],
      order: [[{ model: ProductVariant, as: 'variants' }, 'sort_order', 'ASC']],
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

    parseVariantsInput(req.body.variants) // check colours before saving anything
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

    res.status(201).json(req.body.variants !== undefined ? await applyVariants(req, product) : product)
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

    parseVariantsInput(req.body.variants) // check colours before saving anything
    const image_url = await resolveImageUrl(req)
    if (image_url !== undefined) product.image_url = image_url

    await product.save()

    res.json(req.body.variants !== undefined ? await applyVariants(req, product) : product)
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

// References (Sprint 4 updates)
//
// Title: Multer: Node.js middleware for handling multipart/form-data
// Author: Express.js (expressjs/multer contributors)
// Date: (N/A)
// Version: 2.4.0
// Availability: https://github.com/expressjs/multer
//
// Title: Node.js image and video upload | Documentation
// Author: Cloudinary
// Date: (N/A)
// Version: cloudinary 2.11.0
// Availability: https://cloudinary.com/documentation/node_image_and_video_upload
//
// Title: Transactions | Sequelize
// Author: Sequelize
// Date: (N/A)
// Version: Sequelize 6.37.8
// Availability: https://sequelize.org/docs/v6/other-topics/transactions/
//
// Title: Eager Loading | Sequelize
// Author: Sequelize
// Date: (N/A)
// Version: Sequelize 6.37.8
// Availability: https://sequelize.org/docs/v6/advanced-association-concepts/eager-loading/
