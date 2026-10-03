// src/controllers/paymentController.cjs
// Sprint 3 — Yoco transactions vs order records reconciliation
const { Op } = require('sequelize')
const { Order, PaymentTransaction } = require('../models/index.cjs')
const { reconcilePayments } = require('../services/paymentReconciliation.cjs')

/**
 * GET /api/admin/payments/reconciliation
 */
const getReconciliation = async (req, res, next) => {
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
}

module.exports = { getReconciliation }
