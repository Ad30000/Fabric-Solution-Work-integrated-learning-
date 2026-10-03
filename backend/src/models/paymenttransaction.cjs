const { DataTypes } = require('sequelize')

module.exports = (sequelize) => {
  const PaymentTransaction = sequelize.define(
    'PaymentTransaction',
    {
      payment_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      yoco_payment_id: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
      },
      order_id: { type: DataTypes.INTEGER, allowNull: true },
      amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
      status: {
        type: DataTypes.ENUM('Paid', 'Failed'),
        allowNull: false,
      },
      gateway_created_at: { type: DataTypes.DATE, allowNull: true },
      created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    },
    {
      tableName: 'PaymentTransactions',
      timestamps: false,
    }
  )

  PaymentTransaction.associate = (models) => {
    PaymentTransaction.belongsTo(models.Order, { foreignKey: 'order_id' })
  }

  return PaymentTransaction
}
