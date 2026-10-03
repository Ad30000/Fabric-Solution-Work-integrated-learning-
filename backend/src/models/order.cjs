const { DataTypes } = require('sequelize')

module.exports = (sequelize) => {
  const Order = sequelize.define(
    'Order',
    {
      order_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      user_id: { type: DataTypes.INTEGER, allowNull: true },
      status: {
        type: DataTypes.ENUM(
          'Pending',
          'Paid',
          'Failed',
          'Shipped',
          'Out for Delivery',
          'Ready',
          'Delivered',
          'Collected'
        ),
        defaultValue: 'Pending',
      },
      total_amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
      delivery_address: { type: DataTypes.TEXT, allowNull: false },
      yoco_payment_id: { type: DataTypes.STRING(100), allowNull: true },
      created_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      
    },
    {
      tableName: 'Orders',
      timestamps: false,
    }
  )

  Order.associate = (models) => {
    Order.belongsTo(models.User, { foreignKey: 'user_id' })
    Order.hasMany(models.OrderItem, { foreignKey: 'order_id' })
  }

  return Order
}
