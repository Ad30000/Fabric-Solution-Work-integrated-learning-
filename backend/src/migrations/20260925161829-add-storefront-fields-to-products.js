'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Products', 'sale_price', {
      type: Sequelize.DECIMAL(10, 2),
      allowNull: true,
    })

    await queryInterface.addColumn('Products', 'on_sale', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    })

    await queryInterface.addColumn('Products', 'featured', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    })
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('Products', 'featured')
    await queryInterface.removeColumn('Products', 'on_sale')
    await queryInterface.removeColumn('Products', 'sale_price')
  },
}