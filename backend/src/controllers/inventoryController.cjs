// src/controllers/inventoryController.cjs
// Sprint 3 — admin inventory view + audited manual stock corrections
const {
  sequelize,
  User,
  Product,
  Category,
  InventoryAdjustment,
  ProductVariant,
} = require('../models/index.cjs')
const { syncProductStock, ACTIVE_VARIANTS_INCLUDE } = require('../services/variantService.cjs')

/**
 * GET /api/admin/inventory
 * All non-deleted products (including zero-stock ones).
 */
const listInventory = async (req, res, next) => {
  try {
    const products = await Product.findAll({
      where: { is_active: true },
      include: [
        { model: Category, attributes: ['category_id', 'name', 'slug'] },
        ACTIVE_VARIANTS_INCLUDE(),
      ],
      order: [
        ['name', 'ASC'],
        [{ model: ProductVariant, as: 'variants' }, 'sort_order', 'ASC'],
      ],
    })
    return res.json({ products })
  } catch (error) {
    return next(error)
  }
}

/**
 * PATCH /api/admin/inventory/:productId
 * Body: { stock_quantity, reason, variant_id? }
 * Products with colours are adjusted per colour (variant_id required); the
 * product total is then recalculated from its colours.
 * Every change is written to InventoryAdjustments with admin id + timestamp.
 */
const adjustStock = async (req, res, next) => {
  const newQuantity = Number(req.body.stock_quantity)
  const reason = String(req.body.reason || '').trim()

  if (!Number.isInteger(newQuantity) || newQuantity < 0) {
    return res.status(400).json({ message: 'stock_quantity must be a non-negative integer.' })
  }
  if (reason.length < 3 || reason.length > 255) {
    return res.status(400).json({ message: 'A reason between 3 and 255 characters is required.' })
  }

  const transaction = await sequelize.transaction()
  try {
    const product = await Product.findByPk(req.params.productId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    })
    if (!product) {
      await transaction.rollback()
      return res.status(404).json({ message: 'Product not found.' })
    }

    const colours = ProductVariant
      ? await ProductVariant.findAll({
          where: { product_id: product.product_id, is_active: true },
          transaction,
        })
      : []
    const variantId = Number(req.body.variant_id) || null
    let variant = null
    if (colours.length > 0) {
      variant = colours.find((v) => v.variant_id === variantId)
      if (!variant) {
        await transaction.rollback()
        return res.status(400).json({
          message: 'This product has colours. Choose which colour to adjust.',
        })
      }
    }

    const target = variant || product
    const oldQuantity = Number(target.stock_quantity)
    await target.update({ stock_quantity: newQuantity }, { transaction })
    if (variant) await syncProductStock(product.product_id, transaction)

    const adjustment = await InventoryAdjustment.create(
      {
        product_id: product.product_id,
        variant_id: variant?.variant_id || null,
        admin_id: req.user.user_id,
        old_quantity: oldQuantity,
        new_quantity: newQuantity,
        change_amount: newQuantity - oldQuantity,
        reason: variant ? `[${variant.color_name}] ${reason}`.slice(0, 255) : reason,
      },
      { transaction }
    )
    if (variant) await product.reload({ transaction })

    await transaction.commit()
    return res.json({
      message: 'Stock level updated.',
      product,
      adjustment,
    })
  } catch (error) {
    await transaction.rollback()
    return next(error)
  }
}

/**
 * GET /api/admin/inventory/:productId/audit
 */
const getInventoryAudit = async (req, res, next) => {
  try {
    const adjustments = await InventoryAdjustment.findAll({
      where: { product_id: req.params.productId },
      include: [
        {
          model: User,
          as: 'Admin',
          attributes: ['user_id', 'name', 'email'],
        },
      ],
      order: [['created_at', 'DESC']],
    })
    return res.json({ adjustments })
  } catch (error) {
    return next(error)
  }
}

module.exports = { listInventory, adjustStock, getInventoryAudit }

// References (Sprint 4 updates)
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
