require('dotenv').config()

const app = require('./app.cjs')
const sequelize = require('./config/database.cjs')

const PORT = process.env.PORT || 4000

async function start() {
  try {
    await sequelize.authenticate()
    console.log('Database connection established.')
  } catch (err) {
    console.error('Unable to connect to the database:', err.message)

    if (process.env.NODE_ENV === 'production') {
      process.exit(1)
    }
  }

  app.listen(PORT, () => {
    console.log(`KZN Fasteners API listening on port ${PORT}`)
  })
}

start()
