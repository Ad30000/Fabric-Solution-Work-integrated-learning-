'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Orders', {
      order_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'Users', key: 'user_id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      status: {
        type: Sequelize.ENUM(
          'Pending',
          'Paid',
          'Failed',
          'Shipped',
          'Out for Delivery',
          'Ready',
          'Delivered',
          'Collected'
        ),
        defaultValue: 'Pending',
      },
      total_amount: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      delivery_address: { type: Sequelize.TEXT, allowNull: false },
      yoco_payment_id: { type: Sequelize.STRING(100), allowNull: true },
      created_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW,
      },
    })

    await queryInterface.addIndex('Orders', ['user_id'])
  },

  async down(queryInterface) {
    await queryInterface.dropTable('Orders')
  },
}
