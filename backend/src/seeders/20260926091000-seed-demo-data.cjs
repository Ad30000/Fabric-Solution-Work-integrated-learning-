'use strict'

const bcrypt = require('bcrypt')
const { QueryTypes } = require('sequelize')

async function rows(queryInterface, sql, replacements = {}) {
  return queryInterface.sequelize.query(sql, { replacements, type: QueryTypes.SELECT })
}

async function one(queryInterface, sql, replacements = {}) {
  const result = await rows(queryInterface, sql, replacements)
  return result[0]
}

module.exports = {
  async up(queryInterface) {
    const now = new Date()
    // Demo accounts get a real bcrypt hash (password: admin123) so the normal
    // login path works too, not only the development bypass.
    const demoPasswordHash = await bcrypt.hash('admin123', 12)

    const usersToCreate = [
      ['Demo Admin', 'admin.demo@kznfasteners.local', '0310000000', 'admin'],
      ['Demo Customer', 'customer.demo@kznfasteners.local', '0712345678', 'customer'],
    ]
    for (const [name, email, phone, role] of usersToCreate) {
      const existing = await one(queryInterface, 'SELECT user_id FROM Users WHERE email = :email', { email })
      if (!existing) {
        await queryInterface.bulkInsert('Users', [{
          name,
          email,
          password_hash: demoPasswordHash,
          phone,
          role,
          created_at: now,
        }])
      }
    }

    const admin = await one(queryInterface, 'SELECT user_id FROM Users WHERE email = :email', { email: 'admin.demo@kznfasteners.local' })
    const customer = await one(queryInterface, 'SELECT user_id FROM Users WHERE email = :email', { email: 'customer.demo@kznfasteners.local' })

    const categories = await rows(queryInterface, 'SELECT category_id, slug FROM Categories')
    const categoryId = Object.fromEntries(categories.map(category => [category.slug, category.category_id]))

    const products = [
      ['Premium Velvet Fabric', 299.99, 'fabrics', 45],
      ['Cotton Canvas Fabric', 159.99, 'fabrics', 30],
      ['Designer Pattern Fabric', 189.99, 'fabrics', 22],
      ['Multi-Color Textile Bundle', 449.99, 'fabrics', 15],
      ['Premium Brown Leather', 899.99, 'genuine-leather', 18],
      ['Black Leather Hide', 799.99, 'genuine-leather', 12],
      ['Leather Craft Pieces', 349.99, 'genuine-leather', 25],
      ['Heavy-Duty Staples - 5000 Pack', 89.99, 'staples-fasteners', 100],
      ['Decorative Tacks Set', 45.99, 'staples-fasteners', 75],
      ['Upholstery Nails - Gold Finish', 59.99, 'staples-fasteners', 60],
      ['Professional Staple Gun', 399.99, 'upholstery-tools', 20],
      ['Upholstery Needle Set', 79.99, 'upholstery-tools', 35],
      ['Fabric Cutting Shears', 129.99, 'upholstery-tools', 0],
    ]

    for (const [name, price, slug, stock] of products) {
      const existing = await one(queryInterface, 'SELECT product_id FROM Products WHERE name = :name', { name })
      if (!existing) {
        await queryInterface.bulkInsert('Products', [{
          name,
          description: `${name} supplied by KZN Fasteners & Fabrics.`,
          price,
          category_id: categoryId[slug],
          material_type: slug,
          stock_quantity: stock,
          image_url: null,
          is_active: true,
        }])
      }
    }

    const productRows = await rows(queryInterface, 'SELECT product_id, name FROM Products')
    const productId = Object.fromEntries(productRows.map(product => [product.name, product.product_id]))
    const fabricId = productId['Premium Velvet Fabric']

    const existingDemoOrders = await rows(queryInterface, "SELECT order_id FROM Orders WHERE customer_contact = 'customer.demo@kznfasteners.local'")
    if (existingDemoOrders.length === 0) {
      const demoOrders = [
        { status: 'Pending', total: 299.99, payment: null },
        { status: 'Paid', total: 450.0, payment: 'demo-payment-match' },
        { status: 'Shipped', total: 650.0, payment: 'demo-payment-mismatch' },
        { status: 'Out for Delivery', total: 399.99, payment: 'demo-payment-out-for-delivery' },
        { status: 'Delivered', total: 899.99, payment: 'demo-payment-delivered' },
        { status: 'Ready', total: 129.99, payment: 'demo-payment-ready' },
        { status: 'Collected', total: 129.99, payment: 'demo-payment-collected' },
      ]

      for (let index = 0; index < demoOrders.length; index += 1) {
        const data = demoOrders[index]
        await queryInterface.bulkInsert('Orders', [{
          user_id: customer.user_id,
          quote_id: null,
          customer_name: 'Demo Customer',
          customer_contact: 'customer.demo@kznfasteners.local',
          customer_email: 'customer.demo@kznfasteners.local',
          customer_phone: '0712345678',
          status: data.status,
          total_amount: data.total,
          delivery_address: '1 Demo Street, Durban, KwaZulu-Natal',
          yoco_payment_id: data.payment,
          created_at: new Date(now.getTime() - (demoOrders.length - index) * 60000),
        }])
      }

      const orders = await rows(queryInterface, `SELECT order_id, status, total_amount, yoco_payment_id, created_at FROM Orders WHERE customer_contact = 'customer.demo@kznfasteners.local' ORDER BY order_id ASC`)
      for (const order of orders) {
        await queryInterface.bulkInsert('OrderItems', [{ order_id: order.order_id, product_id: fabricId, quantity: 1, unit_price: order.total_amount }])
        const stages = ['Pending']
        if (['Paid', 'Shipped', 'Out for Delivery', 'Delivered', 'Ready', 'Collected'].includes(order.status)) stages.push('Paid')
        if (['Shipped', 'Out for Delivery', 'Delivered', 'Ready', 'Collected'].includes(order.status)) stages.push('Shipped')
        if (['Out for Delivery', 'Delivered'].includes(order.status)) stages.push('Out for Delivery')
        if (order.status === 'Delivered') stages.push('Delivered')
        if (['Ready', 'Collected'].includes(order.status)) stages.push('Ready')
        if (order.status === 'Collected') stages.push('Collected')
        await queryInterface.bulkInsert('OrderStatusHistory', stages.map((status, stageIndex) => ({
          order_id: order.order_id,
          status,
          note: 'Demo status history',
          changed_by_admin_id: stageIndex === 0 ? null : admin.user_id,
          changed_at: new Date(new Date(order.created_at).getTime() + stageIndex * 1000),
        })))
      }
    }

    const existingQuote = await one(queryInterface, "SELECT quote_id FROM QuoteRequests WHERE name = 'Demo Trade Customer' ORDER BY quote_id DESC")
    if (!existingQuote) {
      await queryInterface.bulkInsert('QuoteRequests', [{
        user_id: customer.user_id,
        name: 'Demo Trade Customer',
        contact: '0712345678',
        email: 'trade.demo@example.com',
        phone: '0712345678',
        message: 'Please quote for a small workshop upholstery order.',
        submission_channel: 'Website',
        status: 'New',
        admin_price: null,
        sent_at: null,
        converted_order_id: null,
        created_at: now,
      }])
      const quote = await one(queryInterface, "SELECT quote_id FROM QuoteRequests WHERE name = 'Demo Trade Customer' ORDER BY quote_id DESC")
      await queryInterface.bulkInsert('QuoteItems', [
        { quote_id: quote.quote_id, product_id: productId['Premium Velvet Fabric'], quantity: 2 },
        { quote_id: quote.quote_id, product_id: productId['Heavy-Duty Staples - 5000 Pack'], quantity: 4 },
      ])
    }

    const orders = await rows(queryInterface, "SELECT order_id, yoco_payment_id FROM Orders WHERE customer_contact = 'customer.demo@kznfasteners.local'")
    const byPayment = Object.fromEntries(orders.filter(order => order.yoco_payment_id).map(order => [order.yoco_payment_id, order]))
    const payments = [
      ['demo-payment-match', 450.0],
      ['demo-payment-mismatch', 999.0],
      ['demo-payment-out-for-delivery', 399.99],
      ['demo-payment-delivered', 899.99],
      ['demo-payment-ready', 129.99],
      ['demo-payment-collected', 129.99],
      ['demo-orphan-payment', 120.0],
    ]
    for (const [paymentRef, amount] of payments) {
      const existing = await one(queryInterface, 'SELECT payment_id FROM PaymentTransactions WHERE yoco_payment_id = :paymentRef', { paymentRef })
      if (!existing) {
        await queryInterface.bulkInsert('PaymentTransactions', [{
          yoco_payment_id: paymentRef,
          order_id: byPayment[paymentRef]?.order_id || null,
          amount,
          status: 'Paid',
          gateway_created_at: now,
          created_at: now,
        }])
      }
    }
  },

  async down(queryInterface) {
    const demoOrders = await rows(queryInterface, "SELECT order_id FROM Orders WHERE customer_contact = 'customer.demo@kznfasteners.local'")
    const orderIds = demoOrders.map(order => order.order_id)
    const quoteRows = await rows(queryInterface, "SELECT quote_id FROM QuoteRequests WHERE name = 'Demo Trade Customer'")
    const quoteIds = quoteRows.map(quote => quote.quote_id)
    await queryInterface.bulkDelete('PaymentTransactions', { yoco_payment_id: ['demo-payment-match','demo-payment-mismatch','demo-payment-out-for-delivery','demo-payment-delivered','demo-payment-ready','demo-payment-collected','demo-orphan-payment'] })
    if (quoteIds.length) await queryInterface.bulkDelete('QuoteItems', { quote_id: quoteIds })
    if (orderIds.length) {
      await queryInterface.bulkDelete('OrderStatusHistory', { order_id: orderIds })
      await queryInterface.bulkDelete('OrderItems', { order_id: orderIds })
      await queryInterface.bulkDelete('Orders', { order_id: orderIds })
    }
    if (quoteIds.length) await queryInterface.bulkDelete('QuoteRequests', { quote_id: quoteIds })
    await queryInterface.bulkDelete('Products', { name: ['Premium Velvet Fabric','Cotton Canvas Fabric','Designer Pattern Fabric','Multi-Color Textile Bundle','Premium Brown Leather','Black Leather Hide','Leather Craft Pieces','Heavy-Duty Staples - 5000 Pack','Decorative Tacks Set','Upholstery Nails - Gold Finish','Professional Staple Gun','Upholstery Needle Set','Fabric Cutting Shears'] })
    await queryInterface.bulkDelete('Users', { email: ['admin.demo@kznfasteners.local','customer.demo@kznfasteners.local'] })
  },
}
