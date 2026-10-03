'use strict'

module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkInsert('Categories', [
      { name: 'Fabrics', slug: 'fabrics' },
      { name: 'Genuine Leather', slug: 'genuine-leather' },
      { name: 'Staples & Fasteners', slug: 'staples-fasteners' },
      { name: 'Upholstery Tools', slug: 'upholstery-tools' },
    ], { ignoreDuplicates: true }) // safe to re-run db:seed
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('Categories', null, {})
  },
}
