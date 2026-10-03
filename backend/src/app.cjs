const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')
const cookieParser = require('cookie-parser')

const routes = require('./routes/index.cjs')
const { notFound, errorHandler } = require('./middleware/errorHandler.cjs')

const app = express()

// 1️⃣ CORS first
app.use(
  cors({
    origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
    credentials: true,
  })
)

// 2️⃣ Security & logging
app.use(helmet())
app.use(morgan('dev'))
app.use(cookieParser())

// 3️⃣ Body parser — conditional so webhook gets raw body
app.use((req, res, next) => {
  if (req.originalUrl === '/api/webhooks/yoco') {
    express.raw({ type: 'application/json' })(req, res, next)
  } else {
    express.json()(req, res, next)
  }
})

// 4️⃣ Routes
app.use('/api', routes)

// 5️⃣ Error handlers
app.use(notFound)
app.use(errorHandler)

module.exports = app