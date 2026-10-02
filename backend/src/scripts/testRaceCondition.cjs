// src/scripts/testRaceCondition.cjs
//
// Simulates two webhooks landing at the same time for the same low-stock product.
// Run with: node src/scripts/testRaceCondition.cjs

require('dotenv').config()
const { Order, OrderItem, Product } = require('../models/index.cjs')
const { decrementStockForOrder } = require('../services/stockServices.cjs')

async function setup() {
  // Create two test orders for the same product
  const product = await Product.findOne({ where: { stock_quantity: 1 } })

  if (!product) {
    console.log('No product with stock_quantity = 1. Adjust and retry.')
    process.exit(1)
  }

  const [orderA, orderB] = await Promise.all([
    Order.create({
      status: 'Pending',
      total_amount: product.price,
      delivery_address: 'Race test A',
    }),
    Order.create({
      status: 'Pending',
      total_amount: product.price,
      delivery_address: 'Race test B',
    }),
  ])

  await OrderItem.bulkCreate([
    { order_id: orderA.order_id, product_id: product.product_id, quantity: 1, unit_price: product.price },
    { order_id: orderB.order_id, product_id: product.product_id, quantity: 1, unit_price: product.price },
  ])

  return { product, orderA, orderB }
}

async function run() {
  const { product, orderA, orderB } = await setup()
  const sequelize = Order.sequelize

  console.log(`Starting stock: ${product.stock_quantity} for product ${product.product_id}`)

  // Fire both decrements at the same time
  const results = await Promise.allSettled([
    sequelize.transaction((t) => decrementStockForOrder(orderA.order_id, t)),
    sequelize.transaction((t) => decrementStockForOrder(orderB.order_id, t)),
  ])

  results.forEach((r, i) => {
    const label = i === 0 ? 'Order A' : 'Order B'
    if (r.status === 'fulfilled') console.log(`${label}: ✅ decremented`)
    else console.log(`${label}: ❌ failed — ${r.reason.message}`)
  })

  const finalProduct = await Product.findByPk(product.product_id)
  console.log(`Final stock: ${finalProduct.stock_quantity}`)
  console.log(`Final is_active: ${finalProduct.is_active}`)

  if (finalProduct.stock_quantity < 0) {
    console.log('❌ FAIL — oversold (negative stock)')
  } else if (finalProduct.stock_quantity === 0) {
    console.log('✅ PASS — exactly one order consumed the last unit, no oversell')
  } else {
    console.log('⚠️  UNEXPECTED — stock should have hit 0')
  }

  process.exit(0)
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})