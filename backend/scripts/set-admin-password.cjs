// scripts/set-admin-password.cjs
// Sets (or creates) an admin login with a strong random password.
//
//   npm run admin:password -- admin@example.com
//
// Uses the database settings from backend/.env, or from DB_* / NODE_ENV
// variables set in the terminal (e.g. to update the live Aiven database).
// The new password is printed once - save it straight away.
require('dotenv').config()

const crypto = require('crypto')
const bcrypt = require('bcrypt')
const { User, sequelize } = require('../src/models/index.cjs')

// No look-alike characters (0/O, 1/l/I) and nothing that breaks shells
const CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#*-_=+'

function generatePassword(length = 20) {
  let password = ''
  for (let i = 0; i < length; i += 1) {
    password += CHARSET[crypto.randomInt(CHARSET.length)]
  }
  return password
}

async function main() {
  const email = String(process.argv[2] || '').trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error('Usage: npm run admin:password -- admin@example.com')
    process.exitCode = 1
    return
  }

  const password = generatePassword()
  const passwordHash = await bcrypt.hash(password, 12)

  const existing = await User.findOne({ where: { email } })
  if (existing) {
    await existing.update({ password_hash: passwordHash, role: 'admin' })
    console.log(`Updated admin password for ${email}`)
  } else {
    await User.create({ name: 'Admin', email, password_hash: passwordHash, role: 'admin' })
    console.log(`Created admin account ${email}`)
  }

  console.log(`Database: ${sequelize.config.host}/${sequelize.config.database}`)
  console.log(`\nNEW PASSWORD (save it now - it is not shown again):\n\n  ${password}\n`)
}

main()
  .catch((error) => {
    console.error('Failed:', error.message)
    process.exitCode = 1
  })
  .finally(() => sequelize.close())

// References (Sprint 4 updates)
//
// Title: Crypto: crypto.randomInt([min, ]max[, callback]) | Node.js Documentation
// Author: OpenJS Foundation
// Date: (N/A)
// Version: Node.js 20
// Availability: https://nodejs.org/api/crypto.html#cryptorandomintmin-max-callback
//
// Title: node.bcrypt.js
// Author: kelektiv and contributors
// Date: (N/A)
// Version: bcrypt 6.0.0
// Availability: https://github.com/kelektiv/node.bcrypt.js
//
// Title: Authentication - OWASP Cheat Sheet Series
// Author: OWASP Foundation
// Date: (N/A)
// Version: (N/A)
// Availability: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
//
// Title: Model Querying - Basics | Sequelize
// Author: Sequelize
// Date: (N/A)
// Version: Sequelize 6.37.8
// Availability: https://sequelize.org/docs/v6/core-concepts/model-querying-basics/
