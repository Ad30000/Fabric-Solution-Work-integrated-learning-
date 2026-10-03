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
      quote_id: { type: DataTypes.INTEGER, allowNull: true },
      customer_name: { type: DataTypes.STRING(100), allowNull: true },
      customer_contact: { type: DataTypes.STRING(150), allowNull: true },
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
      delivery_address: { type: DataTypes.TEXT, allowNull: true },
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
    Order.belongsTo(models.QuoteRequest, { foreignKey: 'quote_id', as: 'SourceQuote' })
    Order.hasMany(models.OrderItem, { foreignKey: 'order_id' })
    Order.hasMany(models.OrderStatusHistory, { foreignKey: 'order_id' })
    Order.hasMany(models.PaymentTransaction, { foreignKey: 'order_id' })
  }

  return Order
}
