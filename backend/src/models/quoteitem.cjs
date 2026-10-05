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
      // Chosen colour (null for products without colours); color_name is a copy
      variant_id: { type: DataTypes.INTEGER, allowNull: true },
      color_name: { type: DataTypes.STRING(60), allowNull: true },
    },
    {
      tableName: 'QuoteItems',
      timestamps: false,
    }
  )

  QuoteItem.associate = (models) => {
    QuoteItem.belongsTo(models.QuoteRequest, { foreignKey: 'quote_id' })
    QuoteItem.belongsTo(models.Product, { foreignKey: 'product_id' })
    QuoteItem.belongsTo(models.ProductVariant, { foreignKey: 'variant_id', as: 'variant' })
  }

  return QuoteItem
}

// References (Sprint 4 updates)
//
// Title: Associations | Sequelize
// Author: Sequelize
// Date: (N/A)
// Version: Sequelize 6.37.8
// Availability: https://sequelize.org/docs/v6/core-concepts/assocs/
