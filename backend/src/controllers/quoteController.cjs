// src/controllers/quoteController.cjs
// Sprint 3 — quote requests (public create + admin list/price/send/convert)
const {
  sequelize,
  User,
  Product,
  QuoteRequest,
  QuoteItem,
  ProductVariant,
  Order,
  OrderItem,
  OrderStatusHistory,
} = require('../models/index.cjs')
const { requireConsent, consentRecord } = require('../services/privacyService.cjs')
const { activeVariantsByProduct, resolveLineVariant } = require('../services/variantService.cjs')
const { effectivePrice } = require('../services/pricing.cjs')

// Same product + same colour is merged; different colours stay separate lines
function normaliseItems(items) {
  if (!Array.isArray(items)) return []
  const combined = new Map()

  for (const item of items) {
    const productId = Number(item.product_id)
    const quantity = Number(item.quantity)
    const variantId = Number(item.variant_id) || null
    if (!Number.isInteger(productId) || productId <= 0) continue
    if (!Number.isInteger(quantity) || quantity <= 0) continue
    const key = `${productId}:${variantId || 0}`
    const line = combined.get(key) || { product_id: productId, variant_id: variantId, quantity: 0 }
    line.quantity += quantity
    combined.set(key, line)
  }

  return [...combined.values()]
}

function quoteIncludes() {
  return [
    {
      model: QuoteItem,
      include: [
        {
          model: Product,
          attributes: ['product_id', 'name', 'price', 'stock_quantity', 'image_url'],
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

/**
 * POST /api/quotes  (public)
 * Body: { name, contact, email?, phone?, message?, submission_channel?, items: [{product_id, quantity}] }
 */
const createQuote = async (req, res, next) => {
  const name = String(req.body.name || '').trim()
  const email = String(req.body.email || '').trim()
  const phone = String(req.body.phone || '').trim()
  const contact = String(req.body.contact || phone || email).trim()
  const message = String(req.body.message || '').trim()
  const submissionChannel = req.body.submission_channel === 'WhatsApp' ? 'WhatsApp' : 'Website'
  const items = normaliseItems(req.body.items)

  if (name.length < 2 || name.length > 100) {
    return res.status(400).json({ message: 'Name must be between 2 and 100 characters.' })
  }
  if (contact.length < 5 || contact.length > 150) {
    return res.status(400).json({ message: 'A valid phone number or email is required.' })
  }
  if (message.length > 2000) {
    return res.status(400).json({ message: 'Message must be 2000 characters or fewer.' })
  }
  if (items.length === 0) {
    return res.status(400).json({ message: 'Select at least one product.' })
  }
  // POPIA: personal information is only processed with explicit consent
  try {
    requireConsent(req.body)
  } catch (error) {
    return res.status(error.status).json({ message: error.message })
  }

  const transaction = await sequelize.transaction()
  try {
    const productIds = [...new Set(items.map((item) => item.product_id))]
    const products = await Product.findAll({
      where: { product_id: productIds, is_active: true },
      transaction,
    })

    if (products.length !== productIds.length) {
      await transaction.rollback()
      return res.status(400).json({ message: 'One or more selected products are unavailable.' })
    }

    // Products with colours need a valid colour on each line
    const productMap = new Map(products.map((p) => [p.product_id, p]))
    const variantsMap = await activeVariantsByProduct(productIds, transaction)
    let quoteLines
    try {
      quoteLines = items.map((item) => {
        const { variant, color_name } = resolveLineVariant(
          productMap.get(item.product_id),
          item.variant_id,
          variantsMap
        )
        return { ...item, variant_id: variant?.variant_id || null, color_name }
      })
    } catch (error) {
      await transaction.rollback()
      return res.status(400).json({ message: error.message })
    }

    const quote = await QuoteRequest.create(
      {
        user_id: null,
        name,
        contact,
        email: email || null,
        phone: phone || null,
        message: message || null,
        submission_channel: submissionChannel,
        status: 'New',
        ...consentRecord(),
      },
      { transaction }
    )

    await QuoteItem.bulkCreate(
      quoteLines.map((item) => ({ ...item, quote_id: quote.quote_id })),
      { transaction }
    )

    const created = await QuoteRequest.findByPk(quote.quote_id, {
      include: [
        {
          model: QuoteItem,
          include: [{ model: Product, attributes: ['product_id', 'name', 'price'] }],
        },
      ],
      transaction,
    })

    await transaction.commit()

    return res.status(201).json({
      message: 'Quote request submitted successfully.',
      quote: created,
    })
  } catch (error) {
    await transaction.rollback()
    return next(error)
  }
}

/**
 * GET /api/admin/quotes  — newest first
 */
const listQuotes = async (req, res, next) => {
  try {
    const quotes = await QuoteRequest.findAll({
      include: quoteIncludes(),
      order: [['created_at', 'DESC']],
    })
    return res.json({ quotes })
  } catch (error) {
    return next(error)
  }
}

/**
 * PATCH /api/admin/quotes/:id/price   Body: { admin_price }
 */
const priceQuote = async (req, res, next) => {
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
}

/**
 * PATCH /api/admin/quotes/:id/sent
 */
const markQuoteSent = async (req, res, next) => {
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
}

/**
 * Returns the quote lines that can't be supplied from current stock.
 * Lines for the same product and colour are added together first.
 * A colour line is checked against that colour's stock; other lines against
 * the product's stock. Hidden products or colours count as 0 available.
 */
function findStockShortages(quoteItems) {
  const needed = new Map()
  for (const item of quoteItems) {
    const variantId = item.variant_id || null
    const key = `${item.product_id}:${variantId || ''}`
    const entry = needed.get(key) || { item, requested: 0 }
    entry.requested += Number(item.quantity) || 0
    needed.set(key, entry)
  }

  const shortages = []
  for (const { item, requested } of needed.values()) {
    const product = item.Product
    const variant = item.variant_id ? item.variant : null
    let available = 0
    if (product && product.is_active !== false) {
      if (item.variant_id) {
        available = variant && variant.is_active !== false ? Number(variant.stock_quantity) || 0 : 0
      } else {
        available = Number(product.stock_quantity) || 0
      }
    }
    if (requested > available) {
      const colour = item.color_name || variant?.color_name
      shortages.push({
        product_id: item.product_id,
        variant_id: item.variant_id || null,
        name: `${product?.name || `Product ${item.product_id}`}${colour ? ` (${colour})` : ''}`,
        requested,
        available,
      })
    }
  }
  return shortages
}

/**
 * POST /api/admin/quotes/:id/convert
 * Creates a live order from the quote without re-entering customer details.
 */
const convertQuote = async (req, res, next) => {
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
      include: [{ model: Product }, { model: ProductVariant, as: 'variant', required: false }],
      transaction,
    })

    if (quoteItems.length === 0) {
      await transaction.rollback()
      return res.status(400).json({ message: 'Quote has no products and cannot be converted.' })
    }

    // Stock is only taken off when the order is paid, but an order should not
    // be created for items (or colours) the shop can no longer supply.
    const shortages = findStockShortages(quoteItems)
    if (shortages.length > 0) {
      await transaction.rollback()
      return res.status(409).json({
        message: `Not enough stock to convert this quote: ${shortages
          .map((s) => `${s.name} (${s.available} available, ${s.requested} quoted)`)
          .join('; ')}. Adjust the stock or the quote first.`,
        shortages,
      })
    }

    const quoteEmail = quote.email || (String(quote.contact).includes('@') ? quote.contact : null)
    const quotePhone = quote.phone || (!String(quote.contact).includes('@') ? quote.contact : null)

    let userId = quote.user_id
    if (!userId && quoteEmail) {
      const user = await User.findOne({
        where: { email: quoteEmail.toLowerCase() },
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
        customer_email: quoteEmail,
        customer_phone: quotePhone,
        status: 'Pending',
        total_amount: Number(quote.admin_price).toFixed(2),
        delivery_address: null,
        // the customer's consent was given on the quote
        consent_at: quote.consent_at || null,
        privacy_policy_version: quote.privacy_policy_version || null,
      },
      { transaction }
    )

    // Spread the quoted total across items in proportion to catalogue price
    const catalogueTotal = quoteItems.reduce(
      (sum, item) => sum + effectivePrice(item.Product) * Number(item.quantity),
      0
    )
    const quotedTotal = Number(quote.admin_price)

    const orderItems = quoteItems.map((item) => {
      const catalogueUnitPrice = effectivePrice(item.Product)
      const proportionalUnitPrice =
        catalogueTotal > 0
          ? (quotedTotal * catalogueUnitPrice) / catalogueTotal
          : quotedTotal / quoteItems.length / Number(item.quantity)

      return {
        order_id: order.order_id,
        product_id: item.product_id,
        variant_id: item.variant_id || null,
        color_name: item.color_name || null,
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
        changed_by_admin_id: req.user.user_id,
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
}

module.exports = {
  createQuote,
  listQuotes,
  priceQuote,
  markQuoteSent,
  convertQuote,
}

// References (Sprint 4 updates)
//
// Title: Transactions | Sequelize
// Author: Sequelize
// Date: (N/A)
// Version: Sequelize 6.37.8
// Availability: https://sequelize.org/docs/v6/other-topics/transactions/
//
// Title: Model Querying - Basics | Sequelize
// Author: Sequelize
// Date: (N/A)
// Version: Sequelize 6.37.8
// Availability: https://sequelize.org/docs/v6/core-concepts/model-querying-basics/
