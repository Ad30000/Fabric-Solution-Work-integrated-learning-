'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    const orderForeignKeys = await queryInterface.getForeignKeyReferencesForTable('Orders')
    const userForeignKey = orderForeignKeys.find(
      (reference) => reference.columnName === 'user_id' || reference.column_name === 'user_id'
    )
    if (userForeignKey?.constraintName) {
      await queryInterface.removeConstraint('Orders', userForeignKey.constraintName)
    }

    await queryInterface.changeColumn('Orders', 'user_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
    })
    await queryInterface.addConstraint('Orders', {
      fields: ['user_id'],
      type: 'foreign key',
      name: 'fk_orders_user_sprint3',
      references: { table: 'Users', field: 'user_id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    })

    await queryInterface.changeColumn('Orders', 'delivery_address', {
      type: Sequelize.TEXT,
      allowNull: true,
    })

    await queryInterface.addColumn('Orders', 'quote_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: { model: 'QuoteRequests', key: 'quote_id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    })
    await queryInterface.addColumn('Orders', 'customer_name', {
      type: Sequelize.STRING(100),
      allowNull: true,
    })
    await queryInterface.addColumn('Orders', 'customer_contact', {
      type: Sequelize.STRING(150),
      allowNull: true,
    })

    await queryInterface.addColumn('QuoteRequests', 'submission_channel', {
      type: Sequelize.ENUM('Website', 'WhatsApp'),
      allowNull: false,
      defaultValue: 'Website',
    })
    await queryInterface.addColumn('QuoteRequests', 'email', {
      type: Sequelize.STRING(150),
      allowNull: true,
    })
    await queryInterface.addColumn('QuoteRequests', 'phone', {
      type: Sequelize.STRING(30),
      allowNull: true,
    })
    await queryInterface.addColumn('QuoteRequests', 'sent_at', {
      type: Sequelize.DATE,
      allowNull: true,
    })
    await queryInterface.addColumn('QuoteRequests', 'converted_order_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: { model: 'Orders', key: 'order_id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    })

    await queryInterface.createTable('QuoteItems', {
      quote_item_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      quote_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'QuoteRequests', key: 'quote_id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      product_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'Products', key: 'product_id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      quantity: { type: Sequelize.INTEGER, allowNull: false },
    })
    await queryInterface.addIndex('QuoteItems', ['quote_id'])
    await queryInterface.addIndex('QuoteItems', ['product_id'])

    await queryInterface.createTable('OrderStatusHistory', {
      history_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      order_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'Orders', key: 'order_id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      status: { type: Sequelize.STRING(40), allowNull: false },
      note: { type: Sequelize.STRING(255), allowNull: true },
      changed_by_admin_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'Users', key: 'user_id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      changed_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
    })
    await queryInterface.addIndex('OrderStatusHistory', ['order_id'])

    await queryInterface.createTable('InventoryAdjustments', {
      adjustment_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      product_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'Products', key: 'product_id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      admin_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'Users', key: 'user_id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      old_quantity: { type: Sequelize.INTEGER, allowNull: false },
      new_quantity: { type: Sequelize.INTEGER, allowNull: false },
      change_amount: { type: Sequelize.INTEGER, allowNull: false },
      reason: { type: Sequelize.STRING(255), allowNull: false },
      created_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
    })
    await queryInterface.addIndex('InventoryAdjustments', ['product_id'])
    await queryInterface.addIndex('InventoryAdjustments', ['admin_id'])

    await queryInterface.createTable('PaymentTransactions', {
      payment_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      yoco_payment_id: {
        type: Sequelize.STRING(100),
        allowNull: false,
        unique: true,
      },
      order_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'Orders', key: 'order_id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      amount: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      status: {
        type: Sequelize.ENUM('Paid', 'Failed'),
        allowNull: false,
      },
      gateway_created_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
    })
    await queryInterface.addIndex('PaymentTransactions', ['order_id'])
    await queryInterface.addIndex('PaymentTransactions', ['yoco_payment_id'])

    await queryInterface.addIndex('Orders', ['quote_id'])
    await queryInterface.addIndex('QuoteRequests', ['converted_order_id'])
  },

  async down(queryInterface, Sequelize) {
    // Drop any foreign key on the given column first — MySQL will not drop an
    // index/column that a foreign key constraint still depends on.
    async function dropForeignKeys(table, column) {
      const references = await queryInterface.getForeignKeyReferencesForTable(table)
      for (const reference of references) {
        const columnName = reference.columnName || reference.column_name
        if (columnName === column && reference.constraintName) {
          await queryInterface.removeConstraint(table, reference.constraintName)
        }
      }
    }

    await queryInterface.dropTable('PaymentTransactions')
    await queryInterface.dropTable('InventoryAdjustments')
    await queryInterface.dropTable('OrderStatusHistory')
    await queryInterface.dropTable('QuoteItems')

    await dropForeignKeys('QuoteRequests', 'converted_order_id')
    await queryInterface.removeColumn('QuoteRequests', 'converted_order_id')
    await queryInterface.removeColumn('QuoteRequests', 'sent_at')
    await queryInterface.removeColumn('QuoteRequests', 'phone')
    await queryInterface.removeColumn('QuoteRequests', 'email')
    await queryInterface.removeColumn('QuoteRequests', 'submission_channel')

    await dropForeignKeys('Orders', 'quote_id')
    await queryInterface.removeColumn('Orders', 'customer_contact')
    await queryInterface.removeColumn('Orders', 'customer_name')
    await queryInterface.removeColumn('Orders', 'quote_id')

    // NOTE: reverting to NOT NULL fails if guest/quote orders exist
    // (user_id or delivery_address NULL). Delete or fix those rows first.
    await queryInterface.changeColumn('Orders', 'delivery_address', {
      type: Sequelize.TEXT,
      allowNull: false,
    })
    await dropForeignKeys('Orders', 'user_id')
    await queryInterface.changeColumn('Orders', 'user_id', {
      type: Sequelize.INTEGER,
      allowNull: false,
    })
    await queryInterface.addConstraint('Orders', {
      fields: ['user_id'],
      type: 'foreign key',
      name: 'fk_orders_user_original',
      references: { table: 'Users', field: 'user_id' },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    })
  },
}
