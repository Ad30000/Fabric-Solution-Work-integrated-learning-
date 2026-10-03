const { reconcilePayments } = require('../services/paymentReconciliation.cjs')

describe('Sprint 3 payment reconciliation', () => {
  test('flags a deliberately mismatched payment amount', () => {
    const records = reconcilePayments(
      [
        {
          payment_id: 1,
          yoco_payment_id: 'pay-1',
          order_id: 10,
          amount: 999,
          status: 'Paid',
          created_at: '2026-09-26T08:00:00.000Z',
        },
      ],
      [
        {
          order_id: 10,
          yoco_payment_id: 'pay-1',
          total_amount: 450,
          status: 'Paid',
          created_at: '2026-09-26T08:00:00.000Z',
        },
      ]
    )

    expect(records[0].mismatch).toBe(true)
    expect(records[0].issues).toContain('Amount mismatch')
  })

  test('accepts matching paid payment and order records', () => {
    const records = reconcilePayments(
      [
        {
          payment_id: 1,
          yoco_payment_id: 'pay-1',
          order_id: 10,
          amount: 450,
          status: 'Paid',
          created_at: '2026-09-26T08:00:00.000Z',
        },
      ],
      [
        {
          order_id: 10,
          yoco_payment_id: 'pay-1',
          total_amount: 450,
          status: 'Paid',
          created_at: '2026-09-26T08:00:00.000Z',
        },
      ]
    )

    expect(records[0].mismatch).toBe(false)
    expect(records[0].issues).toEqual([])
  })
})
