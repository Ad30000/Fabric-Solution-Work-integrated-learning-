'use strict'

// Colours (variants) for products such as fabrics: each colour has its own
// stock count and optional photo. Order and quote lines remember which colour
// was chosen (variant_id) plus a copy of the colour name, so history still
// reads correctly if a colour is later renamed or removed.
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('ProductVariants', {
      variant_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      product_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'Products', key: 'product_id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      color_name: { type: Sequelize.STRING(60), allowNull: false },
      color_hex: { type: Sequelize.STRING(7), allowNull: true },
      image_url: { type: Sequelize.STRING(500), allowNull: true },
      stock_quantity: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    })
    await queryInterface.addIndex('ProductVariants', ['product_id', 'is_active'], {
      name: 'product_variants_product_active',
    })

    for (const table of ['OrderItems', 'QuoteItems', 'InventoryAdjustments']) {
      await queryInterface.addColumn(table, 'variant_id', {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'ProductVariants', key: 'variant_id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      })
    }
    for (const table of ['OrderItems', 'QuoteItems']) {
      await queryInterface.addColumn(table, 'color_name', {
        type: Sequelize.STRING(60),
        allowNull: true,
      })
    }
  },

  async down(queryInterface) {
    // MySQL needs the foreign keys gone before the columns can be dropped
    async function dropVariantForeignKeys(table) {
      const refs = await queryInterface.getForeignKeyReferencesForTable(table)
      for (const ref of refs) {
        if (ref.columnName === 'variant_id') {
          await queryInterface.removeConstraint(table, ref.constraintName)
        }
      }
    }

    for (const table of ['OrderItems', 'QuoteItems']) {
      await queryInterface.removeColumn(table, 'color_name')
    }
    for (const table of ['OrderItems', 'QuoteItems', 'InventoryAdjustments']) {
      await dropVariantForeignKeys(table)
      await queryInterface.removeColumn(table, 'variant_id')
    }
    await queryInterface.dropTable('ProductVariants')
  },
}

// References (Sprint 4 updates)
//
// Title: Migrations | Sequelize
// Author: Sequelize
// Date: (N/A)
// Version: Sequelize 6.37.8 / sequelize-cli 6.6.5
// Availability: https://sequelize.org/docs/v6/other-topics/migrations/
//
// Title: Query Interface | Sequelize
// Author: Sequelize
// Date: (N/A)
// Version: Sequelize 6.37.8
// Availability: https://sequelize.org/docs/v6/other-topics/query-interface/
