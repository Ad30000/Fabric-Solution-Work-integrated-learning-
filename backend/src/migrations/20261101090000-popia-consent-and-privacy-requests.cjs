'use strict'

// POPIA (lecturer feedback, Nov 2026)
// 1. Orders and quote requests record WHEN the customer consented and to
//    WHICH version of the Privacy Policy (proof of consent, POPIA s11).
// 2. PrivacyRequests stores data-subject requests (access, correction,
//    deletion, objection - POPIA s23-25) so the business can show it
//    answered each one.
module.exports = {
  async up(queryInterface, Sequelize) {
    for (const table of ['Orders', 'QuoteRequests']) {
      await queryInterface.addColumn(table, 'consent_at', {
        type: Sequelize.DATE,
        allowNull: true,
      })
      await queryInterface.addColumn(table, 'privacy_policy_version', {
        type: Sequelize.STRING(20),
        allowNull: true,
      })
      await queryInterface.addColumn(table, 'anonymised_at', {
        type: Sequelize.DATE,
        allowNull: true,
      })
    }

    await queryInterface.createTable('PrivacyRequests', {
      request_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      request_type: {
        type: Sequelize.ENUM('access', 'correction', 'deletion', 'objection'),
        allowNull: false,
      },
      name: { type: Sequelize.STRING(100), allowNull: false },
      email: { type: Sequelize.STRING(150), allowNull: false },
      details: { type: Sequelize.TEXT, allowNull: true },
      status: {
        type: Sequelize.ENUM('New', 'In progress', 'Completed', 'Rejected'),
        allowNull: false,
        defaultValue: 'New',
      },
      admin_note: { type: Sequelize.STRING(500), allowNull: true },
      resolved_by_admin_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'Users', key: 'user_id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      resolved_at: { type: Sequelize.DATE, allowNull: true },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    })
    await queryInterface.addIndex('PrivacyRequests', ['status', 'created_at'], {
      name: 'privacy_requests_status_created',
    })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('PrivacyRequests')
    for (const table of ['Orders', 'QuoteRequests']) {
      await queryInterface.removeColumn(table, 'anonymised_at')
      await queryInterface.removeColumn(table, 'privacy_policy_version')
      await queryInterface.removeColumn(table, 'consent_at')
    }
  },
}

// References
//
// Title: Protection of Personal Information Act 4 of 2013
// Author: Republic of South Africa
// Date: 2013
// Version: Act 4 of 2013
// Availability: https://www.gov.za/documents/protection-personal-information-act
//
// Title: Migrations | Sequelize
// Author: Sequelize
// Date: (N/A)
// Version: Sequelize 6.37.8 / sequelize-cli 6.6.5
// Availability: https://sequelize.org/docs/v6/other-topics/migrations/
