const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')
const cookieParser = require('cookie-parser')

const routes = require('./routes/index.cjs')
const { notFound, errorHandler } = require('./middleware/errorHandler.cjs')

const app = express()

// Allowed browser origins: CORS_ORIGINS (comma-separated, Sprint 4) or the
// older single FRONTEND_ORIGIN setting, falling back to the Vite dev server.
const configuredOrigins = (
  process.env.CORS_ORIGINS ||
  process.env.FRONTEND_ORIGIN ||
  'http://localhost:5173,http://127.0.0.1:5173'
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

app.disable('x-powered-by')

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
)

app.use(
  cors({
    origin(origin, callback) {
      // Non-browser requests (health checks, curl, server-to-server) have no Origin.
      // Unknown origins simply get no CORS headers, so the browser blocks
      // them (instead of the API answering with a 500 error).
      return callback(null, !origin || configuredOrigins.includes(origin))
    },
    credentials: true,
  })
)

app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'))
// The Yoco webhook needs the RAW body to verify its HMAC signature, so it
// must be parsed before express.json() (restored - Sprint 4 had removed it).
app.use('/api/webhooks/yoco', express.raw({ type: 'application/json', limit: '100kb' }))
app.use(express.json({ limit: '100kb' }))
app.use(express.urlencoded({ extended: true, limit: '100kb' }))
app.use(cookieParser())

app.use('/api', routes)

app.use(notFound)
app.use(errorHandler)

module.exports = app
