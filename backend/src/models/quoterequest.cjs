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
      message: { type: DataTypes.TEXT, allowNull: true },
      status: {
        type: DataTypes.ENUM('New', 'Priced', 'Sent', 'Converted'),
        defaultValue: 'New',
      },
      admin_price: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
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
  }

  return QuoteRequest
}
