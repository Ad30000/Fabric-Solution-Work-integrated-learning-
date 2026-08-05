'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('QuoteRequests', {
      quote_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'Users', key: 'user_id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      name: { type: Sequelize.STRING(100), allowNull: false },
      contact: { type: Sequelize.STRING(150), allowNull: false },
      message: { type: Sequelize.TEXT, allowNull: true },
      status: {
        type: Sequelize.ENUM('New', 'Priced', 'Sent', 'Converted'),
        defaultValue: 'New',
      },
      admin_price: { type: Sequelize.DECIMAL(10, 2), allowNull: true },
      created_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW,
      },
    })

    await queryInterface.addIndex('QuoteRequests', ['user_id'])
  },

  async down(queryInterface) {
    await queryInterface.dropTable('QuoteRequests')
  },
}
