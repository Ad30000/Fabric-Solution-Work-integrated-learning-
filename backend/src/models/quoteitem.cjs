const { DataTypes } = require('sequelize')

module.exports = (sequelize) => {
  const QuoteItem = sequelize.define(
    'QuoteItem',
    {
      quote_item_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      quote_id: { type: DataTypes.INTEGER, allowNull: false },
      product_id: { type: DataTypes.INTEGER, allowNull: false },
      quantity: { type: DataTypes.INTEGER, allowNull: false },
    },
    {
      tableName: 'QuoteItems',
      timestamps: false,
    }
  )

  QuoteItem.associate = (models) => {
    QuoteItem.belongsTo(models.QuoteRequest, { foreignKey: 'quote_id' })
    QuoteItem.belongsTo(models.Product, { foreignKey: 'product_id' })
  }

  return QuoteItem
}
