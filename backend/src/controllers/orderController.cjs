const {
  Order,
  OrderItem,
  OrderStatusHistory,
  Product,
} = require('../models/index.cjs')
const { trackingStage } = require('../services/orderStatus.cjs')
const { getPaymentGateway } = require('../services/payments/index.cjs')
const { requireConsent, consentRecord } = require('../services/privacyService.cjs')
const { effectivePrice } = require('../services/pricing.cjs')
const {
  activeVariantsByProduct,
  resolveLineVariant,
} = require('../services/variantService.cjs')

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

    // POPIA: personal information is only processed with explicit consent
    try {
      requireConsent(req.body)
    } catch (error) {
      return res.status(error.status).json({ message: error.message })
    }

    // 1) Fetch all products (and their colours) in one go
    const productIds = [...new Set(items.map((i) => Number(i.product_id)))]
    const products = await Product.findAll({
      where: { product_id: productIds, is_active: true },
    })

    if (products.length !== productIds.length) {
      return res.status(400).json({ message: 'One or more products are invalid' })
    }

    const productMap = new Map(products.map((p) => [p.product_id, p]))
    const variantsMap = await activeVariantsByProduct(productIds)

    // 2) Build order items with SNAPSHOT pricing from DB (not client).
    //    The same product in two colours is two lines; the same colour twice
    //    is merged into one line.
    const lines = new Map()
    for (const item of items) {
      const product = productMap.get(Number(item.product_id))
      const qty = Number(item.quantity)
      if (!Number.isInteger(qty) || qty < 1) {
        return res.status(400).json({ message: 'Invalid quantity' })
      }
      const { variant, color_name } = resolveLineVariant(product, item.variant_id, variantsMap)
      const key = `${product.product_id}:${variant?.variant_id || 0}`
      const line = lines.get(key) || { product, variant, color_name, quantity: 0 }
      line.quantity += qty
      lines.set(key, line)
    }

    let total = 0
    const orderItemsPayload = []
    for (const { product, variant, color_name, quantity } of lines.values()) {
      // Friendly check now; the real, race-safe check happens on payment
      const available = Number(variant ? variant.stock_quantity : product.stock_quantity)
      if (quantity > available) {
        const label = color_name ? `${product.name} (${color_name})` : product.name
        return res.status(409).json({
          message: available > 0
            ? `Only ${available} of ${label} left in stock. Please lower the quantity.`
            : `${label} is out of stock. Please remove it from your cart.`,
        })
      }

      const unitPrice = effectivePrice(product) // ← server-side truth (sale price if on sale)
      total += unitPrice * quantity
      orderItemsPayload.push({
        product_id: product.product_id,
        variant_id: variant?.variant_id || null,
        color_name,
        quantity,
        unit_price: unitPrice, // ← snapshot at time of purchase
      })
    }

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
          ...consentRecord(),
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

    // 4) Create the hosted checkout (payment STRATEGY chosen by the factory)
    //    using the SERVER-COMPUTED total
    const yoco = await getPaymentGateway().createCheckout({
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

const TRACKING_NOT_FOUND =
  "We couldn't find an order with that order number and email address."

const normaliseEmail = (value) => String(value || '').trim().toLowerCase()

// The customer proves the order is theirs by giving the email used at
// checkout (or on the quote the order was created from).
function orderBelongsTo(order, email) {
  const candidates = [order.customer_email, order.customer_contact]
    .map(normaliseEmail)
    .filter((value) => value.includes('@'))
  return candidates.includes(email)
}

/**
 * POST /api/orders/track  (public)
 * Body: { order: "ORD-00012" | 12, email: "customer@example.com" }
 *
 * Replaces the old GET /api/orders/:id/status, which showed the customer's
 * name and delivery address to anyone who guessed an order number.
 * Wrong number and wrong email get the same 404, so the response never
 * reveals whether an order number exists.
 */
const trackOrder = async (req, res, next) => {
  try {
    const orderId = Number(String(req.body?.order ?? '').trim().replace(/^#?ORD-?/i, ''))
    const email = normaliseEmail(req.body?.email)

    if (!Number.isInteger(orderId) || orderId <= 0 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        message: 'Please enter your order number and the email address used for the order.',
      })
    }

    const order = await Order.findByPk(orderId, {
      attributes: [
        'order_id', 'status', 'total_amount', 'customer_name', 'customer_email',
        'customer_contact', 'delivery_address', 'created_at',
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
          attributes: ['item_id', 'quantity', 'unit_price', 'color_name'],
          include: [{
            model: Product,
            attributes: ['product_id', 'name', 'image_url', 'price'],
          }],
        },
      ],
    })

    if (!order || !orderBelongsTo(order, email)) {
      return res.status(404).json({ message: TRACKING_NOT_FOUND })
    }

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
      delivery_address: order.delivery_address,
      created_at: order.created_at,
      history,
      items: (order.OrderItems || []).map((item) => ({
        item_id: item.item_id,
        quantity: item.quantity,
        unit_price: Number(item.unit_price),
        color_name: item.color_name || null,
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

module.exports = { createOrder, trackOrder, TRACKING_NOT_FOUND }

// References (Sprint 4 updates)
//
// Title: Model Querying - Basics | Sequelize
// Author: Sequelize
// Date: (N/A)
// Version: Sequelize 6.37.8
// Availability: https://sequelize.org/docs/v6/core-concepts/model-querying-basics/
//
// Title: Eager Loading | Sequelize
// Author: Sequelize
// Date: (N/A)
// Version: Sequelize 6.37.8
// Availability: https://sequelize.org/docs/v6/advanced-association-concepts/eager-loading/
//
// Title: Accepting a payment
// Author: Yoco
// Date: (N/A)
// Version: Yoco Checkout API
// Availability: https://developer.yoco.com/guides/online-payments
//
// Title: Authentication - OWASP Cheat Sheet Series
// Author: OWASP Foundation
// Date: (N/A)
// Version: (N/A)
// Availability: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
