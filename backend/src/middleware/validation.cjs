const numericId = (value) => /^\d+$/.test(String(value))

function validateProductId(req, res, next) {
  if (!numericId(req.params.id)) {
    return res.status(400).json({ message: 'Product id must be a positive integer' })
  }
  next()
}

function validateProductQuery(req, res, next) {
  const numericFields = ['category_id', 'min_price', 'max_price']
  for (const field of numericFields) {
    if (req.query[field] !== undefined && req.query[field] !== '') {
      const value = Number(req.query[field])
      if (!Number.isFinite(value) || value < 0 || (field === 'category_id' && !Number.isInteger(value))) {
        return res.status(400).json({ message: `${field} must be a valid non-negative ${field === 'category_id' ? 'integer' : 'number'}` })
      }
    }
  }

  if (
    req.query.min_price !== undefined &&
    req.query.max_price !== undefined &&
    Number(req.query.min_price) > Number(req.query.max_price)
  ) {
    return res.status(400).json({ message: 'min_price cannot exceed max_price' })
  }

  next()
}

function validateProductPayload(req, res, next) {
  const body = req.body || {}
  const errors = []

  if (body.name !== undefined) {
    if (typeof body.name !== 'string' || body.name.trim().length < 2 || body.name.trim().length > 150) {
      errors.push('name must be between 2 and 150 characters')
    }
  }

  for (const field of ['price', 'sale_price']) {
    if (body[field] !== undefined && body[field] !== '') {
      const value = Number(body[field])
      if (!Number.isFinite(value) || value < 0) {
        errors.push(`${field} must be a non-negative number`)
      }
    }
  }

  for (const field of ['stock_quantity', 'category_id']) {
    if (body[field] !== undefined && body[field] !== '') {
      const value = Number(body[field])
      if (!Number.isInteger(value) || value < 0) {
        errors.push(`${field} must be a non-negative integer`)
      }
    }
  }

  if (body.image_url !== undefined && body.image_url !== '' && body.image_url !== null) {
    if (typeof body.image_url !== 'string' || !/^https:\/\/\S+$/i.test(body.image_url.trim()) || body.image_url.length > 500) {
      errors.push('image_url must be an https:// link')
    }
  }

  if (body.sale_price !== undefined && body.sale_price !== '' && Number(body.sale_price) > 0 && body.price !== undefined) {
    if (Number(body.sale_price) > Number(body.price)) {
      errors.push('sale_price cannot exceed price')
    }
  }

  if (errors.length) {
    return res.status(400).json({ message: 'Validation failed', errors })
  }

  next()
}

module.exports = {
  validateProductId,
  validateProductQuery,
  validateProductPayload,
}
