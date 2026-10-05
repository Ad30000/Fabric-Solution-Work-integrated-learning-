const { DataTypes } = require('sequelize')

// One colour of a product (e.g. "Navy" velvet) with its own stock and photo
module.exports = (sequelize) => {
  const ProductVariant = sequelize.define(
    'ProductVariant',
    {
      variant_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      product_id: { type: DataTypes.INTEGER, allowNull: false },
      color_name: { type: DataTypes.STRING(60), allowNull: false },
      color_hex: { type: DataTypes.STRING(7), allowNull: true },
      image_url: { type: DataTypes.STRING(500), allowNull: true },
      stock_quantity: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    },
    {
      tableName: 'ProductVariants',
      timestamps: false,
    }
  )

  ProductVariant.associate = (models) => {
    ProductVariant.belongsTo(models.Product, { foreignKey: 'product_id' })
  }

  return ProductVariant
}

// References (Sprint 4 updates)
//
// Title: Associations | Sequelize
// Author: Sequelize
// Date: (N/A)
// Version: Sequelize 6.37.8
// Availability: https://sequelize.org/docs/v6/core-concepts/assocs/
