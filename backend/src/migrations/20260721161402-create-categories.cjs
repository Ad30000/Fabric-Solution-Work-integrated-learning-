'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Categories', {
      category_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      name: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      slug: { type: Sequelize.STRING(80), allowNull: false, unique: true },
    })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('Categories')
  },
}
