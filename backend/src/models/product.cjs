const { DataTypes } = require('sequelize')

module.exports = (sequelize) => {
  const Product = sequelize.define(
    'Product',
    {
      product_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      name: { type: DataTypes.STRING(150), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: true },
      price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
      sale_price: {type: DataTypes.DECIMAL(10, 2),allowNull: true,},
      on_sale: {type: DataTypes.BOOLEAN,allowNull: false,defaultValue: false,},
      featured: {type: DataTypes.BOOLEAN,allowNull: false,defaultValue: false,},
      category_id: { type: DataTypes.INTEGER, allowNull: true },
      material_type: { type: DataTypes.STRING(80), allowNull: true },
      stock_quantity: { type: DataTypes.INTEGER, defaultValue: 0 },
      image_url: { type: DataTypes.STRING(500), allowNull: true },
      is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
    },
    {
      tableName: 'Products',
      timestamps: false,
    }
  )

  Product.associate = (models) => {
    Product.belongsTo(models.Category, { foreignKey: 'category_id' })
    Product.hasMany(models.OrderItem, { foreignKey: 'product_id' })
    Product.hasMany(models.QuoteItem, { foreignKey: 'product_id' })
    Product.hasMany(models.InventoryAdjustment, { foreignKey: 'product_id' })
    // Colours, each with its own stock (see ProductVariant)
    Product.hasMany(models.ProductVariant, { foreignKey: 'product_id', as: 'variants' })
  }

  return Product
}

// References (Sprint 4 updates)
//
// Title: Associations | Sequelize
// Author: Sequelize
// Date: (N/A)
// Version: Sequelize 6.37.8
// Availability: https://sequelize.org/docs/v6/core-concepts/assocs/
