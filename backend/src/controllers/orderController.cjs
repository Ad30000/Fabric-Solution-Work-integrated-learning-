const { Order, OrderItem, Product, User } = require('../models/index.cjs')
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
          status: 'Pending',
          total_amount: total.toFixed(2),
          delivery_address,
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

module.exports = { createOrder }