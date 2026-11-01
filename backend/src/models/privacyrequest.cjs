const { DataTypes } = require('sequelize')

// A POPIA data-subject request (access, correction, deletion or objection)
module.exports = (sequelize) => {
  const PrivacyRequest = sequelize.define(
    'PrivacyRequest',
    {
      request_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      request_type: {
        type: DataTypes.ENUM('access', 'correction', 'deletion', 'objection'),
        allowNull: false,
      },
      name: { type: DataTypes.STRING(100), allowNull: false },
      email: { type: DataTypes.STRING(150), allowNull: false },
      details: { type: DataTypes.TEXT, allowNull: true },
      status: {
        type: DataTypes.ENUM('New', 'In progress', 'Completed', 'Rejected'),
        allowNull: false,
        defaultValue: 'New',
      },
      admin_note: { type: DataTypes.STRING(500), allowNull: true },
      resolved_by_admin_id: { type: DataTypes.INTEGER, allowNull: true },
      resolved_at: { type: DataTypes.DATE, allowNull: true },
      created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    },
    {
      tableName: 'PrivacyRequests',
      timestamps: false,
    }
  )

  PrivacyRequest.associate = (models) => {
    PrivacyRequest.belongsTo(models.User, {
      foreignKey: 'resolved_by_admin_id',
      as: 'resolvedBy',
    })
  }

  return PrivacyRequest
}

// References
//
// Title: Protection of Personal Information Act 4 of 2013 (sections 23-25)
// Author: Republic of South Africa
// Date: 2013
// Version: Act 4 of 2013
// Availability: https://www.gov.za/documents/protection-personal-information-act
