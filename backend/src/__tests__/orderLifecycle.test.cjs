// Design pattern: the order State machine (services/orderStatus.cjs)
jest.mock('../models/index.cjs', () => ({
  OrderStatusHistory: { create: jest.fn() },
}))

const { OrderStatusHistory } = require('../models/index.cjs')
const {
  ORDER_STATES,
  ORDER_STATUSES,
  VALID_TRANSITIONS,
  canTransition,
  transitionOrder,
  InvalidTransitionError,
} = require('../services/orderStatus.cjs')

function makeOrder(status) {
  return { order_id: 9, status, save: jest.fn() }
}

beforeEach(() => jest.clearAllMocks())

describe('order states', () => {
  test('every status has a state, and every next state exists', () => {
    expect(Object.keys(ORDER_STATES).sort()).toEqual([...ORDER_STATUSES].sort())
    for (const state of Object.values(ORDER_STATES)) {
      for (const next of state.next) expect(ORDER_STATES[next]).toBeDefined()
    }
  })

  test('the transition table is derived from the states', () => {
    expect(VALID_TRANSITIONS.Pending).toEqual(['Paid', 'Failed'])
    expect(VALID_TRANSITIONS.Delivered).toEqual([])
  })

  test('final states cannot move, and unknown states never move', () => {
    expect(canTransition('Delivered', 'Pending')).toBe(false)
    expect(canTransition('Collected', 'Shipped')).toBe(false)
    expect(canTransition('Lost', 'Paid')).toBe(false)
  })

  test('a failed payment can be retried', () => {
    expect(canTransition('Failed', 'Paid')).toBe(true)
    expect(canTransition('Failed', 'Pending')).toBe(true)
  })
})

describe('transitionOrder', () => {
  test('saves the new status and writes the tracking history in the same transaction', async () => {
    const order = makeOrder('Paid')
    await transitionOrder(order, 'Shipped', { note: 'Courier collected', adminId: 4, transaction: 'tx' })

    expect(order.status).toBe('Shipped')
    expect(order.save).toHaveBeenCalledWith({ transaction: 'tx' })
    expect(OrderStatusHistory.create).toHaveBeenCalledWith(
      { order_id: 9, status: 'Shipped', note: 'Courier collected', changed_by_admin_id: 4 },
      { transaction: 'tx' }
    )
  })

  test('applies extra changes with the status (e.g. the payment id)', async () => {
    const order = makeOrder('Pending')
    await transitionOrder(order, 'Paid', { changes: { yoco_payment_id: 'p_1' } })
    expect(order).toMatchObject({ status: 'Paid', yoco_payment_id: 'p_1' })
    expect(OrderStatusHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({ note: null, changed_by_admin_id: null }),
      { transaction: undefined }
    )
  })

  test('refuses an invalid move without saving anything', async () => {
    const order = makeOrder('Pending')
    const attempt = transitionOrder(order, 'Delivered')

    await expect(attempt).rejects.toBeInstanceOf(InvalidTransitionError)
    await expect(transitionOrder(order, 'Delivered')).rejects.toMatchObject({
      status: 400,
      message: 'Cannot transition from "Pending" to "Delivered".',
      allowedNext: ['Paid', 'Failed'],
    })
    expect(order.status).toBe('Pending')
    expect(order.save).not.toHaveBeenCalled()
    expect(OrderStatusHistory.create).not.toHaveBeenCalled()
  })
})

// References
//
// Title: State
// Author: Refactoring.Guru (Alexander Shvets)
// Date: (N/A)
// Version: (N/A)
// Availability: https://refactoring.guru/design-patterns/state
