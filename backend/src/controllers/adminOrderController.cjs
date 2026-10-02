// src/controllers/adminOrderController.cjs
const { Op } = require('sequelize')
const { Order, OrderItem, Product } = require('../models/index.cjs')
const { canTransition, ALLOWED_TRANSITIONS } = require('../config/orderStatus')

/**
 * GET /api/admin/stats
 * Returns live counts + total revenue
 */
const getStats = async (req, res, next) => {
  try {
    const [totalProducts, totalOrders, quoteRequests] = await Promise.all([
      Product.count(),
      Order.count(),
      // If you have a Quote model, swap this out. For now, count 0.
      Promise.resolve(0),
    ])

    // Revenue = sum of total_amount for orders that are Paid/Delivered/Collected
    // Adjust the statuses you consider "revenue" to your business rules.
    const revenueRow = await Order.findOne({
      attributes: [
        [
          require('sequelize').fn(
            'COALESCE',
            require('sequelize').fn('SUM', require('sequelize').col('total_amount')),
            0
          ),
          'revenue',
        ],
      ],
      where: {
        status: { [Op.in]: ['Paid', 'Shipped', 'Out for Delivery', 'Delivered', 'Collected'] },
      },
      raw: true,
    })

    const totalRevenue = Number(revenueRow?.revenue || 0)

    res.json({
      totalProducts,
      totalOrders,
      quoteRequests,
      totalRevenue,
    })
  } catch (error) {
    next(error)
  }
}


/**
 * GET /api/admin/orders
 * Query params:
 *   page, limit
 *   status         (single status or 'all')
 *   startDate      (YYYY-MM-DD)
 *   endDate        (YYYY-MM-DD)
 *   search         (matches customer name/email/phone or order id)
 */
const listOrders = async (req, res, next) => {  
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1)
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10))
    const offset = (page - 1) * limit

    const { status, startDate, endDate, search } = req.query
    const where = {}

    if (status && status !== 'all') {
      where.status = status
    }

    if (startDate || endDate) {
      where.created_at = {}
      if (startDate) {
        where.created_at[Op.gte] = new Date(`${startDate}T00:00:00`)
      }
      if (endDate) {
        where.created_at[Op.lte] = new Date(`${endDate}T23:59:59`)
      }
    }

    if (search) {
      where[Op.or] = [
        { customer_name:  { [Op.like]: `%${search}%` } },
        { customer_email: { [Op.like]: `%${search}%` } },
        { customer_phone: { [Op.like]: `%${search}%` } },
      ]
    }

    const { count, rows } = await Order.findAndCountAll({
      where,
      limit,
      offset,
      order: [['order_id', 'DESC']],
      include: [
        {
          model: OrderItem,
          include: [
            {
              model: Product,
              attributes: ['product_id', 'name', 'image_url'],
            },
          ],
        },
      ],
      distinct: true,
    })

    // Shape response for the frontend
    const orders = rows.map((order) => ({
      order_id: order.order_id,
      order_number: `ORD-${String(order.order_id).padStart(5, '0')}`,
      created_at: order.created_at,
      customer_name: order.customer_name,
      customer_email: order.customer_email,
      customer_phone: order.customer_phone,
      total_amount: Number(order.total_amount),
      status: order.status,
      delivery_address: order.delivery_address,
      yoco_payment_id: order.yoco_payment_id,
      items: (order.OrderItems || []).map((item) => ({
        item_id: item.item_id,
        product_id: item.product_id,
        product_name: item.Product?.name || 'Product',
        product_image: item.Product?.image_url || null,
        quantity: item.quantity,
        unit_price: Number(item.unit_price),
        line_total: Number(item.unit_price) * item.quantity,
      })),
    }))

    res.json({
      orders,
      total: count,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * PATCH /api/admin/orders/:id/status
 * Body: { status: 'Shipped' }
 */
const updateOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params
    const { status: newStatus } = req.body

    if (!newStatus) {
      return res.status(400).json({ message: 'Status is required' })
    }

    const order = await Order.findByPk(id)
    if (!order) {
      return res.status(404).json({ message: 'Order not found' })
    }

    if (!canTransition(order.status, newStatus)) {
      return res.status(400).json({
        message: `Cannot transition from "${order.status}" to "${newStatus}".`,
        allowedNext: ALLOWED_TRANSITIONS[order.status] || [],
      })
    }

    order.status = newStatus
    await order.save()

    res.json({
      message: 'Order status updated',
      order_id: order.order_id,
      status: order.status,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * GET /api/admin/orders/:id
 */
const getOrder = async (req, res, next) => {
  try {
    const order = await Order.findByPk(req.params.id, {
      include: [
        {
          model: OrderItem,
          include: [
            { model: Product, attributes: ['product_id', 'name', 'image_url'] },
          ],
        },
      ],
    })

    if (!order) {
      return res.status(404).json({ message: 'Order not found' })
    }

    res.json({ order })
  } catch (error) {
    next(error)
  }
}

module.exports = { listOrders, updateOrderStatus, getOrder, getStats }