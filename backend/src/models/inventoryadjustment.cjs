const { DataTypes } = require('sequelize')

module.exports = (sequelize) => {
  const InventoryAdjustment = sequelize.define(
    'InventoryAdjustment',
    {
      adjustment_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      product_id: { type: DataTypes.INTEGER, allowNull: false },
      variant_id: { type: DataTypes.INTEGER, allowNull: true },
      admin_id: { type: DataTypes.INTEGER, allowNull: false },
      old_quantity: { type: DataTypes.INTEGER, allowNull: false },
      new_quantity: { type: DataTypes.INTEGER, allowNull: false },
      change_amount: { type: DataTypes.INTEGER, allowNull: false },
      reason: { type: DataTypes.STRING(255), allowNull: false },
      created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    },
    {
      tableName: 'InventoryAdjustments',
      timestamps: false,
    }
  )

  InventoryAdjustment.associate = (models) => {
    InventoryAdjustment.belongsTo(models.Product, { foreignKey: 'product_id' })
    InventoryAdjustment.belongsTo(models.ProductVariant, { foreignKey: 'variant_id', as: 'variant' })
    InventoryAdjustment.belongsTo(models.User, {
      foreignKey: 'admin_id',
      as: 'Admin',
    })
  }

  return InventoryAdjustment
}
