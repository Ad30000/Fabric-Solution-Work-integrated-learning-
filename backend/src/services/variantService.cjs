// src/services/variantService.cjs
// Product colours (variants). Each colour has its own stock; the product's
// stock_quantity is kept equal to the total of its active colours so the
// existing listing, "Out of Stock" badges and dashboard keep working.
const { ProductVariant, Product } = require('../models/index.cjs')

const MAX_COLOURS = 30
const HEX = /^#[0-9a-f]{6}$/i

class VariantInputError extends Error {
  constructor(message) {
    super(message)
    this.status = 400
  }
}

// The admin form sends colours as a JSON string inside multipart form data
function parseVariantsInput(raw) {
  if (raw === undefined || raw === null || raw === '') return undefined // not sent
  let list = raw
  if (typeof raw === 'string') {
    try {
      list = JSON.parse(raw)
    } catch {
      throw new VariantInputError('Colours could not be read. Please try again.')
    }
  }
  if (!Array.isArray(list)) throw new VariantInputError('Colours must be a list.')
  if (list.length > MAX_COLOURS) {
    throw new VariantInputError(`A product can have at most ${MAX_COLOURS} colours.`)
  }

  const seen = new Set()
  return list.map((entry, index) => {
    const color_name = String(entry?.color_name || '').trim()
    if (color_name.length < 1 || color_name.length > 60) {
      throw new VariantInputError(`Colour ${index + 1} needs a name (up to 60 characters).`)
    }
    const key = color_name.toLowerCase()
    if (seen.has(key)) throw new VariantInputError(`"${color_name}" is listed twice.`)
    seen.add(key)

    const stock = Number(entry?.stock_quantity ?? 0)
    if (!Number.isInteger(stock) || stock < 0) {
      throw new VariantInputError(`Stock for "${color_name}" must be a whole number of 0 or more.`)
    }

    const color_hex = entry?.color_hex ? String(entry.color_hex).trim() : null
    if (color_hex && !HEX.test(color_hex)) {
      throw new VariantInputError(`"${color_name}" has an invalid colour code.`)
    }

    const image_url = entry?.image_url ? String(entry.image_url).trim() : null
    if (image_url && (!/^https:\/\/\S+$/i.test(image_url) || image_url.length > 500)) {
      throw new VariantInputError(`The photo link for "${color_name}" must start with https://`)
    }

    const variant_id = entry?.variant_id ? Number(entry.variant_id) : null
    return {
      variant_id: Number.isInteger(variant_id) && variant_id > 0 ? variant_id : null,
      color_name,
      color_hex,
      image_url,
      stock_quantity: stock,
      sort_order: index,
      // index of an uploaded file (field "variant_image_<upload>") for this colour
      upload: entry?.upload !== undefined && entry?.upload !== null ? String(entry.upload) : null,
    }
  })
}

/**
 * Replace a product's colours with `variants` (from parseVariantsInput).
 * Colours left out are deactivated, not deleted, so past orders keep them.
 * `uploadedUrls` maps an upload key to the uploaded image's URL.
 */
async function saveVariants(product, variants, uploadedUrls, transaction) {
  const existing = await ProductVariant.findAll({
    where: { product_id: product.product_id },
    transaction,
  })
  const byId = new Map(existing.map((v) => [v.variant_id, v]))
  const byName = new Map(existing.map((v) => [v.color_name.toLowerCase(), v]))
  const keep = new Set()

  for (const input of variants) {
    const image_url =
      (input.upload && uploadedUrls[input.upload]) || input.image_url || null
    const values = {
      color_name: input.color_name,
      color_hex: input.color_hex,
      image_url,
      stock_quantity: input.stock_quantity,
      sort_order: input.sort_order,
      is_active: true,
    }

    // Match by id first, then by name (re-adding a removed colour revives it)
    const match =
      (input.variant_id && byId.get(input.variant_id)) ||
      byName.get(input.color_name.toLowerCase())

    if (match) {
      await match.update(values, { transaction })
      keep.add(match.variant_id)
    } else {
      const created = await ProductVariant.create(
        { ...values, product_id: product.product_id },
        { transaction }
      )
      keep.add(created.variant_id)
    }
  }

  for (const variant of existing) {
    if (!keep.has(variant.variant_id) && variant.is_active) {
      await variant.update({ is_active: false }, { transaction })
    }
  }

  await syncProductStock(product.product_id, transaction)
}

// Product stock = total of its active colours (only when it has colours)
async function syncProductStock(productId, transaction) {
  const variants = await ProductVariant.findAll({
    where: { product_id: productId, is_active: true },
    attributes: ['stock_quantity'],
    transaction,
  })
  if (variants.length === 0) return null
  const total = variants.reduce((sum, v) => sum + Number(v.stock_quantity || 0), 0)
  await Product.update(
    { stock_quantity: total },
    { where: { product_id: productId }, transaction }
  )
  return total
}

// Active colours for a set of products: Map(product_id -> [variants])
async function activeVariantsByProduct(productIds, transaction) {
  const map = new Map()
  if (!productIds.length || !ProductVariant) return map
  const variants = await ProductVariant.findAll({
    where: { product_id: productIds, is_active: true },
    transaction,
  })
  for (const v of variants) {
    if (!map.has(v.product_id)) map.set(v.product_id, [])
    map.get(v.product_id).push(v)
  }
  return map
}

/**
 * Check a cart/quote line's colour. Returns { variant, color_name } or
 * throws VariantInputError with a customer-friendly message.
 */
function resolveLineVariant(product, variantId, variantsMap) {
  const colours = variantsMap.get(product.product_id) || []
  if (colours.length === 0) return { variant: null, color_name: null }

  const id = Number(variantId)
  const variant = colours.find((v) => v.variant_id === id)
  if (!variant) {
    throw new VariantInputError(
      variantId
        ? `The colour chosen for ${product.name} is no longer available. Please choose another colour.`
        : `Please choose a colour for ${product.name}.`
    )
  }
  return { variant, color_name: variant.color_name }
}

const ACTIVE_VARIANTS_INCLUDE = () => ({
  model: ProductVariant,
  as: 'variants',
  where: { is_active: true },
  required: false,
  attributes: ['variant_id', 'color_name', 'color_hex', 'image_url', 'stock_quantity', 'sort_order'],
})

module.exports = {
  VariantInputError,
  parseVariantsInput,
  saveVariants,
  syncProductStock,
  activeVariantsByProduct,
  resolveLineVariant,
  ACTIVE_VARIANTS_INCLUDE,
}

// References (Sprint 4 updates)
//
// Title: Associations | Sequelize
// Author: Sequelize
// Date: (N/A)
// Version: Sequelize 6.37.8
// Availability: https://sequelize.org/docs/v6/core-concepts/assocs/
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
