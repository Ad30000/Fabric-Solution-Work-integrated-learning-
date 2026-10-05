// src/services/stockServices.cjs
const { Product, ProductVariant } = require('../models/index.cjs')
const { Op } = require('sequelize')

/**
 * Atomically decrement stock for every item in an order.
 *
 * For each item:
 *   UPDATE Products
 *   SET stock_quantity = stock_quantity - :qty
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
    if (item.variant_id) {
      // A colour: take it from that colour's stock (same atomic guard), then
      // from the product total, which is the sum of its colours
      const [colourAffected] = await ProductVariant.update(
        {
          stock_quantity: ProductVariant.sequelize.literal(
            `stock_quantity - ${Number(item.quantity)}`
          ),
        },
        {
          where: {
            variant_id: item.variant_id,
            stock_quantity: { [Op.gte]: item.quantity },
          },
          transaction,
        }
      )
      if (colourAffected === 0) {
        throw new Error(
          `Insufficient stock for ${item.color_name || 'colour'} of product ${item.product_id} (order ${orderId})`
        )
      }
      await Product.update(
        {
          stock_quantity: Product.sequelize.literal(
            `GREATEST(stock_quantity - ${Number(item.quantity)}, 0)`
          ),
        },
        { where: { product_id: item.product_id }, transaction }
      )
      continue
    }

    const [affected] = await Product.update(
      {
        stock_quantity: Product.sequelize.literal(
          `stock_quantity - ${Number(item.quantity)}`
        ),
        // NOTE (Sprint 3 merge): we no longer set is_active=false at 0 stock.
        // is_active is the soft-delete flag, so flipping it hid sold-out
        // products permanently — even after an admin restocked them via the
        // inventory screen. stock_quantity = 0 is the "unavailable" flag; the
        // storefront already shows an "Out of Stock" badge and blocks Add to Cart.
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

// References (Sprint 4 updates)
//
// Title: Model Querying - Basics | Sequelize
// Author: Sequelize
// Date: (N/A)
// Version: Sequelize 6.37.8
// Availability: https://sequelize.org/docs/v6/core-concepts/model-querying-basics/
//
// Title: Transactions | Sequelize
// Author: Sequelize
// Date: (N/A)
// Version: Sequelize 6.37.8
// Availability: https://sequelize.org/docs/v6/other-topics/transactions/
