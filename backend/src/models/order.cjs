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
      // Sprint 3: guest/quote customer details stored on the order itself
      quote_id: { type: DataTypes.INTEGER, allowNull: true },
      customer_name: { type: DataTypes.STRING(100), allowNull: true },
      customer_contact: { type: DataTypes.STRING(150), allowNull: true },
      customer_email: { type: DataTypes.STRING(150), allowNull: true },
      customer_phone: { type: DataTypes.STRING(30), allowNull: true },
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
      // Nullable since Sprint 3 (orders converted from quotes may not have one yet)
      delivery_address: { type: DataTypes.TEXT, allowNull: true },
      yoco_payment_id: { type: DataTypes.STRING(100), allowNull: true },
      // POPIA: when consent was given, to which policy version, and when the
      // personal details were removed (retention / deletion requests)
      consent_at: { type: DataTypes.DATE, allowNull: true },
      privacy_policy_version: { type: DataTypes.STRING(20), allowNull: true },
      anonymised_at: { type: DataTypes.DATE, allowNull: true },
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
    Order.belongsTo(models.QuoteRequest, { foreignKey: 'quote_id', as: 'SourceQuote' })
    Order.hasMany(models.OrderStatusHistory, { foreignKey: 'order_id' })
    Order.hasMany(models.PaymentTransaction, { foreignKey: 'order_id' })
  }

  return Order
}
