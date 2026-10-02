// src/config/orderStatus.cjs
// Valid transitions per the spec: Paid → Delivered
// (with intermediate fulfilment stages)
const ORDER_STATUSES = [
  'Pending',
  'Paid',
  'Failed',
  'Shipped',
  'Out for Delivery',
  'Ready',
  'Delivered',
  'Collected',
]

// Map of current status -> allowed next statuses
const ALLOWED_TRANSITIONS = {
  Pending: ['Paid', 'Failed'],
  Paid: ['Shipped'],
  Shipped: ['Out for Delivery', 'Delivered', 'Collected'],
  'Out for Delivery': ['Delivered', 'Collected'],
  Ready: ['Collected', 'Delivered'],
  Delivered: [],       // terminal
  Collected: [],       // terminal
  Failed: ['Pending'], // allow retry
}

function canTransition(from, to) {
  if (!ORDER_STATUSES.includes(to)) return false
  if (from === to) return false
  return (ALLOWED_TRANSITIONS[from] || []).includes(to)
}

module.exports = { ORDER_STATUSES, ALLOWED_TRANSITIONS, canTransition }