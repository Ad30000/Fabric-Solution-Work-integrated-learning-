const express = require('express')
const { Order, OrderItem, OrderStatusHistory, Product } = require('../models/index.cjs')
const { trackingStage } = require('../services/orderStatus.cjs')

const router = express.Router()

router.get('/:id/status', async (req, res, next) => {
  try {
    const order = await Order.findByPk(req.params.id, {
      attributes: [
        'order_id', 'status', 'total_amount', 'customer_name', 'customer_contact',
        'delivery_address', 'yoco_payment_id', 'created_at'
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
})

module.exports = router
