const {
  Order,
  OrderItem,
  OrderStatusHistory,
  Product,
} = require('../models/index.cjs')
const { trackingStage } = require('../services/orderStatus.cjs')
const yocoService = require('../services/yocoService.cjs')

const createOrder = async (req, res, next) => {
  try {
    // ✅ Only accept product_id + quantity from the client
    // NEVER trust client prices or totals
    const { items, delivery_address, customer } = req.body

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Cart is empty' })
    }

    if (!delivery_address) {
      return res.status(400).json({ message: 'Delivery address is required' })
    }

    // 1) Fetch all products in one query
    const productIds = items.map((i) => i.product_id)
    const products = await Product.findAll({
      where: { product_id: productIds },
    })

    if (products.length !== productIds.length) {
      return res.status(400).json({ message: 'One or more products are invalid' })
    }

    const productMap = new Map(products.map((p) => [p.product_id, p]))

    // 2) Build order items with SNAPSHOT pricing from DB (not client)
    let total = 0
    const orderItemsPayload = items.map((item) => {
      const product = productMap.get(item.product_id)
      const unitPrice = Number(product.price) // ← server-side truth
      const qty = Number(item.quantity)

      if (qty < 1) {
        throw new Error('Invalid quantity')
      }

      total += unitPrice * qty

      return {
        product_id: product.product_id,
        quantity: qty,
        unit_price: unitPrice, // ← snapshot at time of purchase
      }
    })

    // 3) Create order in a transaction
    const sequelize = Order.sequelize
    const result = await sequelize.transaction(async (t) => {
      const order = await Order.create(
        {
          user_id: req.user?.user_id || null, // or a guest user id
          // Sprint 3: keep the checkout details on the order so admins and
          // order tracking can show who placed it
          customer_name: customer?.fullName || null,
          customer_email: customer?.email || null,
          customer_phone: customer?.phone || null,
          customer_contact: customer?.email || customer?.phone || null,
          status: 'Pending',
          total_amount: total.toFixed(2),
          delivery_address,
        },
        { transaction: t }
      )

      await OrderStatusHistory.create(
        {
          order_id: order.order_id,
          status: 'Pending',
          note: 'Order placed via checkout',
        },
        { transaction: t }
      )

      const itemsWithOrderId = orderItemsPayload.map((it) => ({
        ...it,
        order_id: order.order_id,
      }))

      await OrderItem.bulkCreate(itemsWithOrderId, { transaction: t })

      return order
    })

    // 4) Create Yoco checkout using the SERVER-COMPUTED total
    const yoco = await yocoService.createCheckout({
      amountInCents: Math.round(total * 100),
      orderId: result.order_id,
      customer,
    })

    // 5) Save the Yoco payment id on the order
    result.yoco_payment_id = yoco.checkoutId
    await result.save()

    // 6) Return the payment URL to the frontend
    return res.status(201).json({
      message: 'Order created',
      order_id: result.order_id,
      total: result.total_amount,
      redirectUrl: yoco.redirectUrl,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * GET /api/orders/:id/status  (public — Sprint 3 order tracking)
 * Accepts a numeric id or an "ORD-00012" style order number.
 */
const getOrderStatus = async (req, res, next) => {
  try {
    const orderId = Number(String(req.params.id).replace(/^#?ORD-?/i, ''))
    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(404).json({ message: 'Order not found.' })
    }

    const order = await Order.findByPk(orderId, {
      attributes: [
        'order_id', 'status', 'total_amount', 'customer_name', 'customer_contact',
        'delivery_address', 'yoco_payment_id', 'created_at',
      ],
      include: [
        {
          model: OrderStatusHistory,
          attributes: ['history_id', 'status', 'note', 'changed_at'],
          separate: true,
          order: [['changed_at', 'ASC']],
        },
        {
          model: OrderItem,
          attributes: ['item_id', 'quantity', 'unit_price'],
          include: [{
            model: Product,
            attributes: ['product_id', 'name', 'image_url', 'price'],
          }],
        },
      ],
    })

    if (!order) return res.status(404).json({ message: 'Order not found.' })

    const history = order.OrderStatusHistories || []
    if (history.length === 0) {
      history.push({
        history_id: null,
        status: order.status,
        note: 'Current order status',
        changed_at: order.created_at,
      })
    }

    return res.json({
      order_id: order.order_id,
      order_number: `ORD-${String(order.order_id).padStart(5, '0')}`,
      status: order.status,
      current_stage: trackingStage(order.status),
      total_amount: Number(order.total_amount),
      customer_name: order.customer_name,
      customer_contact: order.customer_contact,
      delivery_address: order.delivery_address,
      payment_reference: order.yoco_payment_id,
      created_at: order.created_at,
      history,
      items: (order.OrderItems || []).map((item) => ({
        item_id: item.item_id,
        quantity: item.quantity,
        unit_price: Number(item.unit_price),
        product: item.Product ? {
          product_id: item.Product.product_id,
          name: item.Product.name,
          image_url: item.Product.image_url,
          price: Number(item.Product.price),
        } : null,
      })),
    })
  } catch (error) {
    return next(error)
  }
}

module.exports = { createOrder, getOrderStatus }