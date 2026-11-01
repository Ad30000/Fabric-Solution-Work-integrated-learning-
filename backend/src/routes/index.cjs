const express = require('express')
const productRoutes = require('./productRoutes.cjs')
const authRoutes = require('./authRoutes.cjs')
const orderRoutes = require('./orderRoutes.cjs')
const adminRoutes = require('./adminRoutes.cjs')
const quoteRoutes = require('./quoteRoutes.cjs')
const { getSitemap } = require('../controllers/seoController.cjs')
const { listCategories } = require('../controllers/categoryController.cjs')
const { createPrivacyRequest } = require('../controllers/privacyController.cjs')
const { privacyRequestRateLimiter } = require('../middleware/loginRateLimiter.cjs')

const router = express.Router()

router.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'kzn-fasteners-api' })
})

// SEO: served at /sitemap.xml on the website via a rewrite rule
router.get('/sitemap.xml', getSitemap)

router.get('/categories', listCategories)

// POPIA: data-subject requests (access, correction, deletion, objection)
router.post('/privacy/requests', privacyRequestRateLimiter, createPrivacyRequest)
router.use('/products', productRoutes)
router.use('/auth', authRoutes)
router.use('/admin', adminRoutes)
router.use('/quotes', quoteRoutes)
router.use('/', orderRoutes)

module.exports = router