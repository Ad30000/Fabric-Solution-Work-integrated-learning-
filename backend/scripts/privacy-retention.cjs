// scripts/privacy-retention.cjs
// POPIA retention clean-up (section 14): removes personal details we no
// longer need. Run it monthly (e.g. a Render cron job or by hand):
//
//   npm run privacy:retention
//
//   - quote requests that never became orders: after 24 months
//   - orders and payments: after 5 years (tax records)
// Totals and products stay so sales reports remain correct.
require('dotenv').config()

const { sequelize } = require('../src/models/index.cjs')
const { applyRetentionPolicy, RETENTION } = require('../src/services/privacyService.cjs')

async function main() {
  const result = await applyRetentionPolicy()
  console.log(
    `Retention complete: ${result.quotesAnonymised} quote(s) older than ${RETENTION.quoteMonths} months ` +
      `and ${result.ordersAnonymised} order(s) older than ${RETENTION.orderYears} years anonymised.`
  )
}

main()
  .catch((error) => {
    console.error('Retention clean-up failed:', error.message)
    process.exitCode = 1
  })
  .finally(() => sequelize.close())
