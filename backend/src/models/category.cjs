const { DataTypes } = require('sequelize')

module.exports = (sequelize) => {
  const Category = sequelize.define(
    'Category',
    {
      category_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      name: { type: DataTypes.STRING(80), allowNull: false, unique: true },
      slug: { type: DataTypes.STRING(80), allowNull: false, unique: true },
    },
    {
      tableName: 'Categories',
      timestamps: false,
    }
  )

  Category.associate = (models) => {
    Category.hasMany(models.Product, { foreignKey: 'category_id' })
  }

  return Category
}
