// src/config/orderStatus.js
// Kept for backwards compatibility with Sprint 2 code.
// The single source of truth for order status rules is now
// src/services/orderStatus.cjs (Sprint 3), which matches the five-stage
// tracking timeline: Pending → Paid → Shipped → Out for Delivery / Ready
// → Delivered / Collected.
const {
  ORDER_STATUSES,
  VALID_TRANSITIONS,
  canTransition,
  trackingStage,
} = require('../services/orderStatus.cjs')

module.exports = {
  ORDER_STATUSES,
  ALLOWED_TRANSITIONS: VALID_TRANSITIONS,
  canTransition,
  trackingStage,
}
