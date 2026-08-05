'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Products', {
      product_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      name: { type: Sequelize.STRING(150), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      price: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      category_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'Categories', key: 'category_id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      material_type: { type: Sequelize.STRING(80), allowNull: true },
      stock_quantity: { type: Sequelize.INTEGER, defaultValue: 0 },
      image_url: { type: Sequelize.STRING(500), allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, defaultValue: true },
    })

    await queryInterface.addIndex('Products', ['category_id'])
  },

  async down(queryInterface) {
    await queryInterface.dropTable('Products')
  },
}
