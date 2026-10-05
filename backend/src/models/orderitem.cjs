const { DataTypes } = require('sequelize')

module.exports = (sequelize) => {
  const OrderItem = sequelize.define(
    'OrderItem',
    {
      item_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      order_id: { type: DataTypes.INTEGER, allowNull: false },
      product_id: { type: DataTypes.INTEGER, allowNull: false },
      quantity: { type: DataTypes.INTEGER, allowNull: false },
      unit_price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
      // Chosen colour (null for products without colours); color_name is a copy
      variant_id: { type: DataTypes.INTEGER, allowNull: true },
      color_name: { type: DataTypes.STRING(60), allowNull: true },
    },
    {
      tableName: 'OrderItems',
      timestamps: false,
    }
  )

  OrderItem.associate = (models) => {
    OrderItem.belongsTo(models.Order, { foreignKey: 'order_id' })
    OrderItem.belongsTo(models.Product, { foreignKey: 'product_id' })
    OrderItem.belongsTo(models.ProductVariant, { foreignKey: 'variant_id', as: 'variant' })
  }

  return OrderItem
}

// References (Sprint 4 updates)
//
// Title: Associations | Sequelize
// Author: Sequelize
// Date: (N/A)
// Version: Sequelize 6.37.8
// Availability: https://sequelize.org/docs/v6/core-concepts/assocs/
