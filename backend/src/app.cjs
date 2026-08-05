const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')

const routes = require('./routes/index.cjs')
const { notFound, errorHandler } = require('./middleware/errorHandler.cjs')

const app = express()

app.use(helmet())
app.use(cors())
app.use(morgan('dev'))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.use('/api', routes)

app.use(notFound)
app.use(errorHandler)

module.exports = app
