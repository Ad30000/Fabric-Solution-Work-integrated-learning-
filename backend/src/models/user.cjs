const { DataTypes } = require('sequelize')

module.exports = (sequelize) => {
  const User = sequelize.define(
    'User',
    {
      user_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        allowNull: true,
        autoIncrement: true,
      },
      name: { type: DataTypes.STRING(100), allowNull: false },
      email: { type: DataTypes.STRING(150), allowNull: false, unique: true },
      password_hash: { type: DataTypes.STRING(255), allowNull: false },
      phone: { type: DataTypes.STRING(20), allowNull: true },
      role: {
        type: DataTypes.ENUM('customer', 'admin'),
        defaultValue: 'customer',
      },
      created_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      tableName: 'Users',
      timestamps: false,
    }
  )

  User.associate = (models) => {
    User.hasMany(models.Order, { foreignKey: 'user_id' })
    User.hasMany(models.QuoteRequest, { foreignKey: 'user_id' })
    User.hasMany(models.InventoryAdjustment, {
      foreignKey: 'admin_id',
      as: 'InventoryAdjustments',
    })
    User.hasMany(models.OrderStatusHistory, {
      foreignKey: 'changed_by_admin_id',
      as: 'OrderStatusChanges',
    })
  }

  return User
}
