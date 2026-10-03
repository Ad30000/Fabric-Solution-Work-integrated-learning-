const express = require('express')
const { Op } = require('sequelize')
const {
  sequelize,
  User,
  Product,
  Category,
  QuoteRequest,
  QuoteItem,
  Order,
  OrderItem,
  OrderStatusHistory,
  InventoryAdjustment,
  PaymentTransaction,
} = require('../models/index.cjs')
const { requireAdmin } = require('../middleware/adminAuth.cjs')
const { canTransition, VALID_TRANSITIONS } = require('../services/orderStatus.cjs')
const { reconcilePayments } = require('../services/paymentReconciliation.cjs')

const router = express.Router()
router.use(requireAdmin)

function quoteIncludes() {
  return [
    {
      model: QuoteItem,
      include: [
        {
          model: Product,
          attributes: ['product_id', 'name', 'price', 'stock_quantity'],
        },
      ],
    },
    {
      model: Order,
      as: 'ConvertedOrder',
      attributes: ['order_id', 'status', 'total_amount'],
      required: false,
    },
  ]
}

router.get('/quotes', async (_req, res, next) => {
  try {
    const quotes = await QuoteRequest.findAll({
      include: quoteIncludes(),
      order: [['created_at', 'DESC']],
    })
    return res.json({ quotes })
  } catch (error) {
    return next(error)
  }
})

router.patch('/quotes/:id/price', async (req, res, next) => {
  try {
    const adminPrice = Number(req.body.admin_price)
    if (!Number.isFinite(adminPrice) || adminPrice <= 0) {
      return res.status(400).json({ message: 'admin_price must be greater than 0.' })
    }

    const quote = await QuoteRequest.findByPk(req.params.id)
    if (!quote) return res.status(404).json({ message: 'Quote request not found.' })
    if (quote.status === 'Converted') {
      return res.status(409).json({ message: 'Converted quotes cannot be repriced.' })
    }

    await quote.update({
      admin_price: adminPrice.toFixed(2),
      status: 'Priced',
    })

    const updated = await QuoteRequest.findByPk(quote.quote_id, {
      include: quoteIncludes(),
    })
    return res.json({ message: 'Quote price saved.', quote: updated })
  } catch (error) {
    return next(error)
  }
})

router.patch('/quotes/:id/sent', async (req, res, next) => {
  try {
    const quote = await QuoteRequest.findByPk(req.params.id)
    if (!quote) return res.status(404).json({ message: 'Quote request not found.' })
    if (!quote.admin_price) {
      return res.status(400).json({ message: 'Assign a price before marking the quote as sent.' })
    }
    if (quote.status === 'Converted') {
      return res.status(409).json({ message: 'Converted quotes cannot be marked as sent.' })
    }

    await quote.update({ status: 'Sent', sent_at: new Date() })
    const updated = await QuoteRequest.findByPk(quote.quote_id, {
      include: quoteIncludes(),
    })
    return res.json({ message: 'Quote marked as sent.', quote: updated })
  } catch (error) {
    return next(error)
  }
})

router.post('/quotes/:id/convert', async (req, res, next) => {
  const transaction = await sequelize.transaction()
  try {
    const quote = await QuoteRequest.findByPk(req.params.id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    })

    if (!quote) {
      await transaction.rollback()
      return res.status(404).json({ message: 'Quote request not found.' })
    }

    if (quote.converted_order_id) {
      const existingOrder = await Order.findByPk(quote.converted_order_id, {
        include: [{ model: OrderItem }],
        transaction,
      })
      await transaction.commit()
      return res.json({
        message: 'Quote was already converted.',
        order: existingOrder,
      })
    }

    if (!quote.admin_price || Number(quote.admin_price) <= 0) {
      await transaction.rollback()
      return res.status(400).json({ message: 'Assign a quote price before conversion.' })
    }

    const quoteItems = await QuoteItem.findAll({
      where: { quote_id: quote.quote_id },
      include: [{ model: Product }],
      transaction,
    })

    if (quoteItems.length === 0) {
      await transaction.rollback()
      return res.status(400).json({ message: 'Quote has no products and cannot be converted.' })
    }

    let userId = quote.user_id
    if (!userId && quote.contact.includes('@')) {
      const user = await User.findOne({
        where: { email: quote.contact.toLowerCase() },
        transaction,
      })
      userId = user?.user_id || null
    }

    const order = await Order.create(
      {
        user_id: userId,
        quote_id: quote.quote_id,
        customer_name: quote.name,
        customer_contact: quote.contact,
        status: 'Pending',
        total_amount: Number(quote.admin_price).toFixed(2),
        delivery_address: null,
      },
      { transaction }
    )

    const catalogueTotal = quoteItems.reduce(
      (sum, item) => sum + Number(item.Product.price) * Number(item.quantity),
      0
    )
    const quotedTotal = Number(quote.admin_price)

    const orderItems = quoteItems.map((item) => {
      const catalogueUnitPrice = Number(item.Product.price)
      const proportionalUnitPrice =
        catalogueTotal > 0
          ? (quotedTotal * catalogueUnitPrice) / catalogueTotal
          : quotedTotal / quoteItems.length / Number(item.quantity)

      return {
        order_id: order.order_id,
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: proportionalUnitPrice.toFixed(2),
      }
    })

    await OrderItem.bulkCreate(orderItems, { transaction })
    await OrderStatusHistory.create(
      {
        order_id: order.order_id,
        status: 'Pending',
        note: `Created from quote #${quote.quote_id}`,
        changed_by_admin_id: req.admin.user_id,
      },
      { transaction }
    )

    await quote.update(
      {
        status: 'Converted',
        converted_order_id: order.order_id,
      },
      { transaction }
    )

    const createdOrder = await Order.findByPk(order.order_id, {
      include: [{ model: OrderItem, include: [{ model: Product }] }],
      transaction,
    })
    await transaction.commit()

    return res.status(201).json({
      message: 'Quote converted to a live order.',
      order: createdOrder,
    })
  } catch (error) {
    await transaction.rollback()
    return next(error)
  }
})

router.get('/inventory', async (_req, res, next) => {
  try {
    const products = await Product.findAll({
      include: [{ model: Category, attributes: ['category_id', 'name', 'slug'] }],
      order: [['name', 'ASC']],
    })
    return res.json({ products })
  } catch (error) {
    return next(error)
  }
})

router.patch('/inventory/:productId', async (req, res, next) => {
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
        admin_id: req.admin.user_id,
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
})

router.get('/inventory/:productId/audit', async (req, res, next) => {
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
})

router.get('/orders', async (_req, res, next) => {
  try {
    const orders = await Order.findAll({
      attributes: [
        'order_id',
        'status',
        'total_amount',
        'customer_name',
        'customer_contact',
        'delivery_address',
        'quote_id',
        'yoco_payment_id',
        'created_at',
      ],
      include: [{
        model: OrderItem,
        include: [{ model: Product, attributes: ['product_id', 'name', 'image_url', 'price'] }],
      }],
      order: [['created_at', 'DESC']],
    })
    return res.json({ orders })
  } catch (error) {
    return next(error)
  }
})

router.patch('/orders/:id/status', async (req, res, next) => {
  const nextStatus = String(req.body.status || '').trim()
  const note = String(req.body.note || '').trim()

  const transaction = await sequelize.transaction()
  try {
    const order = await Order.findByPk(req.params.id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    })
    if (!order) {
      await transaction.rollback()
      return res.status(404).json({ message: 'Order not found.' })
    }

    if (!canTransition(order.status, nextStatus)) {
      await transaction.rollback()
      return res.status(409).json({
        message: `Invalid status transition from ${order.status} to ${nextStatus}.`,
        allowed: VALID_TRANSITIONS[order.status] || [],
      })
    }

    await order.update({ status: nextStatus }, { transaction })
    await OrderStatusHistory.create(
      {
        order_id: order.order_id,
        status: nextStatus,
        note: note || null,
        changed_by_admin_id: req.admin.user_id,
      },
      { transaction }
    )

    await transaction.commit()
    return res.json({ message: 'Order status updated.', order })
  } catch (error) {
    await transaction.rollback()
    return next(error)
  }
})

router.get('/payments/reconciliation', async (_req, res, next) => {
  try {
    const [transactions, orders] = await Promise.all([
      PaymentTransaction.findAll({ order: [['created_at', 'DESC']] }),
      Order.findAll({
        where: { yoco_payment_id: { [Op.ne]: null } },
        order: [['created_at', 'DESC']],
      }),
    ])

    const rows = reconcilePayments(
      transactions.map((item) => item.toJSON()),
      orders.map((item) => item.toJSON())
    )
    const mismatchCount = rows.filter((row) => row.mismatch).length

    return res.json({
      summary: {
        total_records: rows.length,
        mismatches: mismatchCount,
        reconciled: rows.length - mismatchCount,
      },
      records: rows,
    })
  } catch (error) {
    return next(error)
  }
})

module.exports = router
