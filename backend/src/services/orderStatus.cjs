// src/services/orderStatus.cjs
// Design pattern: STATE MACHINE. Each order status is a state that knows
// which states may follow it and which customer tracking stage it shows.
// Every status change in the app goes through transitionOrder(), so the
// rules and the audit trail (OrderStatusHistory) live in one place.

const ORDER_STATES = {
  Pending: { stage: 0, next: ['Paid', 'Failed'] },
  // A customer may retry a failed card payment on the same checkout
  Failed: { stage: 0, next: ['Pending', 'Paid'] },
  Paid: { stage: 1, next: ['Shipped'] },
  Shipped: { stage: 2, next: ['Out for Delivery', 'Ready'] },
  'Out for Delivery': { stage: 3, next: ['Delivered'] },
  Ready: { stage: 3, next: ['Collected'] },
  Delivered: { stage: 4, next: [] },
  Collected: { stage: 4, next: [] },
}

const TRACKING_STATUSES = [
  'Pending',
  'Paid',
  'Shipped',
  'Out for Delivery',
  'Ready',
  'Delivered',
  'Collected',
]

// Every status the Orders.status ENUM accepts
const ORDER_STATUSES = [...TRACKING_STATUSES, 'Failed']

// Kept for existing callers: { Pending: ['Paid', 'Failed'], ... }
const VALID_TRANSITIONS = Object.fromEntries(
  Object.entries(ORDER_STATES).map(([status, state]) => [status, state.next])
)

function canTransition(from, to) {
  return Boolean(ORDER_STATES[from]?.next.includes(to))
}

function trackingStage(status) {
  return ORDER_STATES[status]?.stage ?? 0
}

class InvalidTransitionError extends Error {
  constructor(from, to) {
    super(`Cannot transition from "${from}" to "${to}".`)
    this.status = 400
    this.expose = true
    this.allowedNext = ORDER_STATES[from]?.next || []
  }
}

/**
 * Move an order to a new status and record it in the tracking timeline.
 * Throws InvalidTransitionError for a move the state machine does not allow.
 * @param {object} order  Sequelize Order instance
 * @param {string} to     the new status
 * @param {{ note?: string, adminId?: number, transaction?: object, changes?: object }} options
 */
async function transitionOrder(order, to, { note = null, adminId = null, transaction, changes = {} } = {}) {
  if (!canTransition(order.status, to)) {
    throw new InvalidTransitionError(order.status, to)
  }
  // Loaded lazily so this module stays usable without a database (unit tests)
  const { OrderStatusHistory } = require('../models/index.cjs')

  Object.assign(order, changes)
  order.status = to
  await order.save({ transaction })
  await OrderStatusHistory.create(
    { order_id: order.order_id, status: to, note: note || null, changed_by_admin_id: adminId },
    { transaction }
  )
  return order
}

module.exports = {
  ORDER_STATES,
  TRACKING_STATUSES,
  ORDER_STATUSES,
  VALID_TRANSITIONS,
  canTransition,
  trackingStage,
  transitionOrder,
  InvalidTransitionError,
}

// References
//
// Title: State
// Author: Refactoring.Guru (Alexander Shvets)
// Date: (N/A)
// Version: (N/A)
// Availability: https://refactoring.guru/design-patterns/state
