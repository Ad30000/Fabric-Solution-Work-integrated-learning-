const { canTransition, trackingStage } = require('../services/orderStatus.cjs')

describe('Sprint 3 order tracking rules', () => {
  test('allows the expected fulfilment transitions', () => {
    expect(canTransition('Pending', 'Paid')).toBe(true)
    expect(canTransition('Paid', 'Shipped')).toBe(true)
    expect(canTransition('Shipped', 'Out for Delivery')).toBe(true)
    expect(canTransition('Shipped', 'Ready')).toBe(true)
    expect(canTransition('Out for Delivery', 'Delivered')).toBe(true)
    expect(canTransition('Ready', 'Collected')).toBe(true)
  })

  test('rejects invalid jumps', () => {
    expect(canTransition('Pending', 'Delivered')).toBe(false)
    expect(canTransition('Paid', 'Delivered')).toBe(false)
  })

  test('maps delivery and collection branches into five customer stages', () => {
    expect(trackingStage('Pending')).toBe(0)
    expect(trackingStage('Paid')).toBe(1)
    expect(trackingStage('Shipped')).toBe(2)
    expect(trackingStage('Out for Delivery')).toBe(3)
    expect(trackingStage('Ready')).toBe(3)
    expect(trackingStage('Delivered')).toBe(4)
    expect(trackingStage('Collected')).toBe(4)
  })
})
