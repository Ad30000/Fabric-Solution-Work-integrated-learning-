function toMoney(value) {
  return Number.parseFloat(value || 0)
}

function reconcilePayments(transactions, orders) {
  const ordersById = new Map(orders.map((order) => [Number(order.order_id), order]))
  const paymentsByGatewayId = new Map(
    transactions.map((payment) => [payment.yoco_payment_id, payment])
  )

  const rows = transactions.map((payment) => {
    const order = payment.order_id
      ? ordersById.get(Number(payment.order_id))
      : orders.find(
          (candidate) =>
            candidate.yoco_payment_id &&
            candidate.yoco_payment_id === payment.yoco_payment_id
        )

    const issues = []
    if (!order) {
      issues.push('No matching order')
    } else {
      if (Math.abs(toMoney(payment.amount) - toMoney(order.total_amount)) > 0.009) {
        issues.push('Amount mismatch')
      }
      if (
        order.yoco_payment_id &&
        order.yoco_payment_id !== payment.yoco_payment_id
      ) {
        issues.push('Payment reference mismatch')
      }
      const paidOrderStatuses = [
        'Paid',
        'Shipped',
        'Out for Delivery',
        'Ready',
        'Delivered',
        'Collected',
      ]
      if (payment.status === 'Paid' && !paidOrderStatuses.includes(order.status)) {
        issues.push('Paid transaction but order is not payment-confirmed')
      }
    }

    return {
      type: 'payment',
      payment_id: payment.payment_id,
      yoco_payment_id: payment.yoco_payment_id,
      order_id: order?.order_id || payment.order_id || null,
      payment_amount: toMoney(payment.amount),
      order_amount: order ? toMoney(order.total_amount) : null,
      payment_status: payment.status,
      order_status: order?.status || null,
      mismatch: issues.length > 0,
      issues,
      created_at: payment.gateway_created_at || payment.created_at,
    }
  })

  for (const order of orders) {
    if (
      order.yoco_payment_id &&
      !paymentsByGatewayId.has(order.yoco_payment_id)
    ) {
      rows.push({
        type: 'order',
        payment_id: null,
        yoco_payment_id: order.yoco_payment_id,
        order_id: order.order_id,
        payment_amount: null,
        order_amount: toMoney(order.total_amount),
        payment_status: null,
        order_status: order.status,
        mismatch: true,
        issues: ['Order has no matching payment transaction'],
        created_at: order.created_at,
      })
    }
  }

  return rows.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
}

module.exports = { reconcilePayments }
