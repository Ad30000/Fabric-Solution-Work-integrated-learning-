// src/controllers/inventoryController.cjs
// Sprint 3 — admin inventory view + audited manual stock corrections
const {
  sequelize,
  User,
  Product,
  Category,
  InventoryAdjustment,
} = require('../models/index.cjs')

/**
 * GET /api/admin/inventory
 * All non-deleted products (including zero-stock ones).
 */
const listInventory = async (req, res, next) => {
  try {
    const products = await Product.findAll({
      where: { is_active: true },
      include: [{ model: Category, attributes: ['category_id', 'name', 'slug'] }],
      order: [['name', 'ASC']],
    })
    return res.json({ products })
  } catch (error) {
    return next(error)
  }
}

/**
 * PATCH /api/admin/inventory/:productId
 * Body: { stock_quantity, reason }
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

    const oldQuantity = Number(product.stock_quantity)
    await product.update({ stock_quantity: newQuantity }, { transaction })
    const adjustment = await InventoryAdjustment.create(
      {
        product_id: product.product_id,
        admin_id: req.user.user_id,
        old_quantity: oldQuantity,
        new_quantity: newQuantity,
        change_amount: newQuantity - oldQuantity,
        reason,
      },
      { transaction }
    )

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
