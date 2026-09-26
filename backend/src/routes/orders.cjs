const express = require('express')
const { Order, OrderStatusHistory } = require('../models/index.cjs')
const { trackingStage } = require('../services/orderStatus.cjs')

const router = express.Router()

router.get('/:id/status', async (req, res, next) => {
  try {
    const order = await Order.findByPk(req.params.id, {
      attributes: ['order_id', 'status', 'created_at'],
      include: [
        {
          model: OrderStatusHistory,
          attributes: ['history_id', 'status', 'note', 'changed_at'],
          separate: true,
          order: [['changed_at', 'ASC']],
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
      created_at: order.created_at,
      history,
    })
  } catch (error) {
    return next(error)
  }
})

module.exports = router
