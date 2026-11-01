const { DataTypes } = require('sequelize')

module.exports = (sequelize) => {
  const QuoteRequest = sequelize.define(
    'QuoteRequest',
    {
      quote_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      user_id: { type: DataTypes.INTEGER, allowNull: true },
      name: { type: DataTypes.STRING(100), allowNull: false },
      contact: { type: DataTypes.STRING(150), allowNull: false },
      email: { type: DataTypes.STRING(150), allowNull: true },
      phone: { type: DataTypes.STRING(30), allowNull: true },
      message: { type: DataTypes.TEXT, allowNull: true },
      submission_channel: {
        type: DataTypes.ENUM('Website', 'WhatsApp'),
        defaultValue: 'Website',
      },
      status: {
        type: DataTypes.ENUM('New', 'Priced', 'Sent', 'Converted'),
        defaultValue: 'New',
      },
      admin_price: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
      sent_at: { type: DataTypes.DATE, allowNull: true },
      // POPIA: when consent was given, to which policy version, and when the
      // personal details were removed (retention / deletion requests)
      consent_at: { type: DataTypes.DATE, allowNull: true },
      privacy_policy_version: { type: DataTypes.STRING(20), allowNull: true },
      anonymised_at: { type: DataTypes.DATE, allowNull: true },
      converted_order_id: { type: DataTypes.INTEGER, allowNull: true },
      created_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      tableName: 'QuoteRequests',
      timestamps: false,
    }
  )

  QuoteRequest.associate = (models) => {
    QuoteRequest.belongsTo(models.User, { foreignKey: 'user_id' })
    QuoteRequest.hasMany(models.QuoteItem, { foreignKey: 'quote_id' })
    QuoteRequest.belongsTo(models.Order, {
      foreignKey: 'converted_order_id',
      as: 'ConvertedOrder',
    })
  }

  return QuoteRequest
}
