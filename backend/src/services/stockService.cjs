// src/services/stockServices.cjs
const { Product } = require('../models/index.cjs')
const { Op } = require('sequelize')

/**
 * Atomically decrement stock for every item in an order.
 *
 * For each item:
 *   UPDATE Products
 *   SET stock_quantity = stock_quantity - :qty,
 *       is_active = CASE WHEN stock_quantity - :qty <= 0 THEN false ELSE is_active END
 *   WHERE product_id = :id AND stock_quantity >= :qty
 *
 * If any item cannot be decremented (0 rows affected), the whole
 * transaction throws and rolls back — no partial decrements.
 *
 * Must be called INSIDE an existing transaction.
 */
async function decrementStockForOrder(orderId, transaction) {
  const { OrderItem } = require('../models/index.cjs')

  const items = await OrderItem.findAll({
    where: { order_id: orderId },
    transaction,
  })

  if (!items.length) {
    throw new Error(`Order ${orderId} has no items to decrement`)
  }

  for (const item of items) {
    const [affected] = await Product.update(
      {
        stock_quantity: Product.sequelize.literal(
          `stock_quantity - ${Number(item.quantity)}`
        ),
        // Mark inactive if stock hits 0. This uses the *new* value.
        is_active: Product.sequelize.literal(
          `CASE WHEN stock_quantity - ${Number(item.quantity)} <= 0 THEN false ELSE is_active END`
        ),
      },
      {
        where: {
          product_id: item.product_id,
          stock_quantity: { [Op.gte]: item.quantity }, // ← the atomic guard
        },
        transaction,
      }
    )

    if (affected === 0) {
      // Someone else took the stock. Abort and roll back everything.
      throw new Error(
        `Insufficient stock for product ${item.product_id} (order ${orderId})`
      )
    }
  }
}

module.exports = { decrementStockForOrder }