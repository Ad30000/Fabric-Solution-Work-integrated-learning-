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

const VALID_TRANSITIONS = {
  Pending: ['Paid', 'Failed'],
  Failed: ['Pending'],
  Paid: ['Shipped'],
  Shipped: ['Out for Delivery', 'Ready'],
  'Out for Delivery': ['Delivered'],
  Ready: ['Collected'],
  Delivered: [],
  Collected: [],
}

function canTransition(from, to) {
  return Boolean(VALID_TRANSITIONS[from]?.includes(to))
}

function trackingStage(status) {
  if (status === 'Pending' || status === 'Failed') return 0
  if (status === 'Paid') return 1
  if (status === 'Shipped') return 2
  if (status === 'Out for Delivery' || status === 'Ready') return 3
  if (status === 'Delivered' || status === 'Collected') return 4
  return 0
}

module.exports = {
  TRACKING_STATUSES,
  ORDER_STATUSES,
  VALID_TRANSITIONS,
  canTransition,
  trackingStage,
}
