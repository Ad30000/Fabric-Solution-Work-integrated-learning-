const express = require('express')
const { sequelize, QuoteRequest, QuoteItem, Product } = require('../models/index.cjs')

const router = express.Router()

function normaliseItems(items) {
  if (!Array.isArray(items)) return []
  const combined = new Map()

  for (const item of items) {
    const productId = Number(item.product_id)
    const quantity = Number(item.quantity)
    if (!Number.isInteger(productId) || productId <= 0) continue
    if (!Number.isInteger(quantity) || quantity <= 0) continue
    combined.set(productId, (combined.get(productId) || 0) + quantity)
  }

  return [...combined.entries()].map(([product_id, quantity]) => ({
    product_id,
    quantity,
  }))
}

router.post('/', async (req, res, next) => {
  const name = String(req.body.name || '').trim()
  const contact = String(req.body.contact || '').trim()
  const email = String(req.body.email || '').trim()
  const phone = String(req.body.phone || '').trim()
  const message = String(req.body.message || '').trim()
  const submissionChannel =
    req.body.submission_channel === 'WhatsApp' ? 'WhatsApp' : 'Website'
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

  const transaction = await sequelize.transaction()
  try {
    const productIds = items.map((item) => item.product_id)
    const products = await Product.findAll({
      where: { product_id: productIds, is_active: true },
      transaction,
    })

    if (products.length !== productIds.length) {
      await transaction.rollback()
      return res.status(400).json({ message: 'One or more selected products are unavailable.' })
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
      },
      { transaction }
    )

    await QuoteItem.bulkCreate(
      items.map((item) => ({ ...item, quote_id: quote.quote_id })),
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
})

module.exports = router
