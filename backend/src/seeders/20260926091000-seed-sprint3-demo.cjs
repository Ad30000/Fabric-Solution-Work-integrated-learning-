'use strict'

const { QueryTypes } = require('sequelize')

async function one(queryInterface, sql, replacements = {}) {
  const rows = await queryInterface.sequelize.query(sql, {
    replacements,
    type: QueryTypes.SELECT,
  })
  return rows[0]
}

module.exports = {
  async up(queryInterface) {
    const now = new Date()

    await queryInterface.bulkInsert('Users', [
      {
        name: 'Sprint 3 Demo Admin',
        email: 'admin.demo@kznfasteners.local',
        password_hash: 'development-demo-account-no-password-login',
        phone: '0310000000',
        role: 'admin',
        created_at: now,
      },
      {
        name: 'Sprint 3 Demo Customer',
        email: 'customer.demo@kznfasteners.local',
        password_hash: 'development-demo-account-no-password-login',
        phone: '0712345678',
        role: 'customer',
        created_at: now,
      },
    ])

    const admin = await one(
      queryInterface,
      'SELECT user_id FROM Users WHERE email = :email',
      { email: 'admin.demo@kznfasteners.local' }
    )
    const customer = await one(
      queryInterface,
      'SELECT user_id FROM Users WHERE email = :email',
      { email: 'customer.demo@kznfasteners.local' }
    )

    const categories = await queryInterface.sequelize.query(
      'SELECT category_id, slug FROM Categories',
      { type: QueryTypes.SELECT }
    )
    const categoryId = Object.fromEntries(
      categories.map((category) => [category.slug, category.category_id])
    )

    await queryInterface.bulkInsert('Products', [
      {
        name: 'Premium Upholstery Fabric Roll',
        description: 'Durable upholstery fabric suitable for furniture restoration and custom builds.',
        price: 249.99,
        category_id: categoryId.fabrics,
        material_type: 'Fabric',
        stock_quantity: 12,
        image_url: null,
        is_active: true,
      },
      {
        name: 'Genuine Leather Hide',
        description: 'Full genuine leather hide for premium upholstery projects.',
        price: 1199.0,
        category_id: categoryId['genuine-leather'],
        material_type: 'Leather',
        stock_quantity: 5,
        image_url: null,
        is_active: true,
      },
      {
        name: 'Upholstery Staples Pack',
        description: 'Heavy-duty staple pack for upholstery and fastening work.',
        price: 149.5,
        category_id: categoryId['staples-fasteners'],
        material_type: 'Steel',
        stock_quantity: 0,
        image_url: null,
        is_active: true,
      },
      {
        name: 'Professional Upholstery Stapler',
        description: 'Professional hand stapler for upholstery workshops and installers.',
        price: 849.0,
        category_id: categoryId['upholstery-tools'],
        material_type: 'Tool',
        stock_quantity: 8,
        image_url: null,
        is_active: true,
      },
    ])

    const products = await queryInterface.sequelize.query(
      `SELECT product_id, name FROM Products WHERE name IN (
        'Premium Upholstery Fabric Roll',
        'Genuine Leather Hide',
        'Upholstery Staples Pack',
        'Professional Upholstery Stapler'
      )`,
      { type: QueryTypes.SELECT }
    )
    const productId = Object.fromEntries(
      products.map((product) => [product.name, product.product_id])
    )

    const demoOrders = [
      { status: 'Pending', total: 249.99, payment: null },
      { status: 'Paid', total: 450.0, payment: 'demo-payment-match' },
      { status: 'Shipped', total: 650.0, payment: 'demo-payment-mismatch' },
      { status: 'Out for Delivery', total: 849.0, payment: 'demo-payment-out-for-delivery' },
      { status: 'Delivered', total: 1199.0, payment: 'demo-payment-delivered' },
      { status: 'Ready', total: 299.0, payment: 'demo-payment-ready' },
      { status: 'Collected', total: 299.0, payment: 'demo-payment-collected' },
    ]

    for (let index = 0; index < demoOrders.length; index += 1) {
      const data = demoOrders[index]
      await queryInterface.bulkInsert('Orders', [
        {
          user_id: customer.user_id,
          quote_id: null,
          customer_name: 'Sprint 3 Demo Customer',
          customer_contact: 'customer.demo@kznfasteners.local',
          status: data.status,
          total_amount: data.total,
          delivery_address: '1 Demo Street, Durban, KwaZulu-Natal',
          yoco_payment_id: data.payment,
          created_at: new Date(now.getTime() - (demoOrders.length - index) * 60000),
        },
      ])
    }

    const orders = await queryInterface.sequelize.query(
      `SELECT order_id, status, total_amount, yoco_payment_id, created_at
       FROM Orders
       WHERE customer_contact = 'customer.demo@kznfasteners.local'
       ORDER BY order_id ASC`,
      { type: QueryTypes.SELECT }
    )

    const fabricId = productId['Premium Upholstery Fabric Roll']
    for (const order of orders) {
      await queryInterface.bulkInsert('OrderItems', [
        {
          order_id: order.order_id,
          product_id: fabricId,
          quantity: 1,
          unit_price: order.total_amount,
        },
      ])

      const stages = ['Pending']
      if (['Paid', 'Shipped', 'Out for Delivery', 'Delivered', 'Ready', 'Collected'].includes(order.status)) {
        stages.push('Paid')
      }
      if (['Shipped', 'Out for Delivery', 'Delivered', 'Ready', 'Collected'].includes(order.status)) {
        stages.push('Shipped')
      }
      if (['Out for Delivery', 'Delivered'].includes(order.status)) stages.push('Out for Delivery')
      if (order.status === 'Delivered') stages.push('Delivered')
      if (['Ready', 'Collected'].includes(order.status)) stages.push('Ready')
      if (order.status === 'Collected') stages.push('Collected')

      const history = stages.map((status, stageIndex) => ({
        order_id: order.order_id,
        status,
        note: 'Sprint 3 demo status history',
        changed_by_admin_id: stageIndex === 0 ? null : admin.user_id,
        changed_at: new Date(new Date(order.created_at).getTime() + stageIndex * 1000),
      }))
      await queryInterface.bulkInsert('OrderStatusHistory', history)
    }

    await queryInterface.bulkInsert('QuoteRequests', [
      {
        user_id: customer.user_id,
        name: 'Demo Trade Customer',
        contact: '0712345678',
        message: 'Please quote for a small workshop upholstery order.',
        submission_channel: 'Website',
        status: 'New',
        admin_price: null,
        sent_at: null,
        converted_order_id: null,
        created_at: now,
      },
    ])
    const quote = await one(
      queryInterface,
      'SELECT quote_id FROM QuoteRequests WHERE name = :name ORDER BY quote_id DESC',
      { name: 'Demo Trade Customer' }
    )
    await queryInterface.bulkInsert('QuoteItems', [
      {
        quote_id: quote.quote_id,
        product_id: fabricId,
        quantity: 2,
      },
      {
        quote_id: quote.quote_id,
        product_id: productId['Upholstery Staples Pack'],
        quantity: 4,
      },
    ])

    const byPayment = Object.fromEntries(
      orders.filter((order) => order.yoco_payment_id).map((order) => [order.yoco_payment_id, order])
    )

    await queryInterface.bulkInsert('PaymentTransactions', [
      {
        yoco_payment_id: 'demo-payment-match',
        order_id: byPayment['demo-payment-match'].order_id,
        amount: 450.0,
        status: 'Paid',
        gateway_created_at: now,
        created_at: now,
      },
      {
        yoco_payment_id: 'demo-payment-mismatch',
        order_id: byPayment['demo-payment-mismatch'].order_id,
        amount: 999.0,
        status: 'Paid',
        gateway_created_at: now,
        created_at: now,
      },
      {
        yoco_payment_id: 'demo-payment-out-for-delivery',
        order_id: byPayment['demo-payment-out-for-delivery'].order_id,
        amount: 849.0,
        status: 'Paid',
        gateway_created_at: now,
        created_at: now,
      },
      {
        yoco_payment_id: 'demo-payment-delivered',
        order_id: byPayment['demo-payment-delivered'].order_id,
        amount: 1199.0,
        status: 'Paid',
        gateway_created_at: now,
        created_at: now,
      },
      {
        yoco_payment_id: 'demo-payment-ready',
        order_id: byPayment['demo-payment-ready'].order_id,
        amount: 299.0,
        status: 'Paid',
        gateway_created_at: now,
        created_at: now,
      },
      {
        yoco_payment_id: 'demo-payment-collected',
        order_id: byPayment['demo-payment-collected'].order_id,
        amount: 299.0,
        status: 'Paid',
        gateway_created_at: now,
        created_at: now,
      },
      {
        yoco_payment_id: 'demo-orphan-payment',
        order_id: null,
        amount: 120.0,
        status: 'Paid',
        gateway_created_at: now,
        created_at: now,
      },
    ])
  },

  async down(queryInterface) {
    const demoOrders = await queryInterface.sequelize.query(
      "SELECT order_id FROM Orders WHERE customer_contact = 'customer.demo@kznfasteners.local'",
      { type: QueryTypes.SELECT }
    )
    const orderIds = demoOrders.map((order) => order.order_id)

    const demoQuote = await queryInterface.sequelize.query(
      "SELECT quote_id FROM QuoteRequests WHERE name = 'Demo Trade Customer'",
      { type: QueryTypes.SELECT }
    )
    const quoteIds = demoQuote.map((quote) => quote.quote_id)

    await queryInterface.bulkDelete('PaymentTransactions', {
      yoco_payment_id: [
        'demo-payment-match',
        'demo-payment-mismatch',
        'demo-payment-out-for-delivery',
        'demo-payment-delivered',
        'demo-payment-ready',
        'demo-payment-collected',
        'demo-orphan-payment',
      ],
    })
    if (quoteIds.length) await queryInterface.bulkDelete('QuoteItems', { quote_id: quoteIds })
    if (orderIds.length) {
      await queryInterface.bulkDelete('OrderStatusHistory', { order_id: orderIds })
      await queryInterface.bulkDelete('OrderItems', { order_id: orderIds })
    }
    if (quoteIds.length) await queryInterface.bulkDelete('QuoteRequests', { quote_id: quoteIds })
    if (orderIds.length) await queryInterface.bulkDelete('Orders', { order_id: orderIds })
    await queryInterface.bulkDelete('Products', {
      name: [
        'Premium Upholstery Fabric Roll',
        'Genuine Leather Hide',
        'Upholstery Staples Pack',
        'Professional Upholstery Stapler',
      ],
    })
    await queryInterface.bulkDelete('Users', {
      email: [
        'admin.demo@kznfasteners.local',
        'customer.demo@kznfasteners.local',
      ],
    })
  },
}
