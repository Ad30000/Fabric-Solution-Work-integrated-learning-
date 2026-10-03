const express = require('express')
const { createQuote } = require('../controllers/quoteController.cjs')

const router = express.Router()

// Public: customers submit quote requests (website or WhatsApp channel)
router.post('/', createQuote) // POST /api/quotes

module.exports = router
