const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')
const cookieParser = require('cookie-parser')

const routes = require('./routes/index.cjs')
const { notFound, errorHandler } = require('./middleware/errorHandler.cjs')

const app = express()

app.use(
  cors({
    origin: 'http://localhost:5173',
    credentials: true,
  })
)
app.use(helmet())
app.use(morgan('dev'))
app.use(cookieParser())

// ✅ Conditional body parser BEFORE routes
app.use((req, res, next) => {
  if (req.originalUrl === '/api/webhooks/yoco') {
    express.raw({ type: 'application/json' })(req, res, next)
  } else {
    express.json()(req, res, next)
    express.urlencoded({ extended: true })(req, res, next)
  }
})

// Routes
app.use('/api', routes)

// Error handlers
app.use(notFound)
app.use(errorHandler)

module.exports = app