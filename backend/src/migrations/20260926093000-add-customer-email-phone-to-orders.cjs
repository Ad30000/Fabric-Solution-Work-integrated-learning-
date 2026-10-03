'use strict'

// The Sprint 2 checkout form captures email + phone and the admin order
// screen displays customer_email / customer_phone, but no columns existed
// to store them. Sprint 3 added customer_name / customer_contact; this adds
// the remaining two so checkout details are not lost.
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Orders', 'customer_email', {
      type: Sequelize.STRING(150),
      allowNull: true,
    })
    await queryInterface.addColumn('Orders', 'customer_phone', {
      type: Sequelize.STRING(30),
      allowNull: true,
    })
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('Orders', 'customer_phone')
    await queryInterface.removeColumn('Orders', 'customer_email')
  },
}
