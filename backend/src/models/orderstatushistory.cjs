const { DataTypes } = require('sequelize')

module.exports = (sequelize) => {
  const OrderStatusHistory = sequelize.define(
    'OrderStatusHistory',
    {
      history_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      order_id: { type: DataTypes.INTEGER, allowNull: false },
      status: { type: DataTypes.STRING(40), allowNull: false },
      note: { type: DataTypes.STRING(255), allowNull: true },
      changed_by_admin_id: { type: DataTypes.INTEGER, allowNull: true },
      changed_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    },
    {
      tableName: 'OrderStatusHistory',
      timestamps: false,
    }
  )

  OrderStatusHistory.associate = (models) => {
    OrderStatusHistory.belongsTo(models.Order, { foreignKey: 'order_id' })
    OrderStatusHistory.belongsTo(models.User, {
      foreignKey: 'changed_by_admin_id',
      as: 'ChangedByAdmin',
    })
  }

  return OrderStatusHistory
}
