// src/controllers/seoController.cjs
// GET /api/sitemap.xml - XML sitemap for search engines.
// The static site rewrites /sitemap.xml to this endpoint, so the product list
// is always current. Private pages (admin, cart, checkout) are left out.
const { Product } = require('../models/index.cjs')

const STATIC_PAGES = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/products', changefreq: 'daily', priority: '0.9' },
  { path: '/quote', changefreq: 'monthly', priority: '0.7' },
  { path: '/track-order', changefreq: 'monthly', priority: '0.5' },
  { path: '/terms', changefreq: 'yearly', priority: '0.3' },
  { path: '/privacy', changefreq: 'yearly', priority: '0.3' },
  { path: '/privacy/request', changefreq: 'yearly', priority: '0.3' },
  { path: '/sitemap', changefreq: 'monthly', priority: '0.3' },
]

function siteUrl() {
  const configured =
    process.env.SITE_URL ||
    process.env.FRONTEND_URL ||
    (process.env.CORS_ORIGINS || '').split(',')[0] ||
    'http://localhost:5173'
  return configured.trim().replace(/\/$/, '')
}

const escapeXml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')

function urlEntry(base, { path, changefreq, priority }) {
  return [
    '  <url>',
    `    <loc>${escapeXml(base + path)}</loc>`,
    `    <changefreq>${changefreq}</changefreq>`,
    `    <priority>${priority}</priority>`,
    '  </url>',
  ].join('\n')
}

const getSitemap = async (req, res, next) => {
  try {
    const base = siteUrl()
    const products = await Product.findAll({
      where: { is_active: true },
      attributes: ['product_id'],
      order: [['product_id', 'ASC']],
    })

    const pages = [
      ...STATIC_PAGES,
      ...products.map((product) => ({
        path: `/products/${product.product_id}`,
        changefreq: 'weekly',
        priority: '0.8',
      })),
    ]

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...pages.map((page) => urlEntry(base, page)),
      '</urlset>',
      '',
    ].join('\n')

    res.set('Content-Type', 'application/xml; charset=utf-8')
    res.set('Cache-Control', 'public, max-age=3600')
    return res.send(xml)
  } catch (error) {
    return next(error)
  }
}

module.exports = { getSitemap, siteUrl }

// References (Sprint 4 updates)
//
// Title: sitemaps.org - Protocol
// Author: sitemaps.org
// Date: 21 November 2016
// Version: Sitemap protocol 0.9
// Availability: https://www.sitemaps.org/protocol.html
//
// Title: Cache-Control header - HTTP | MDN
// Author: MDN contributors
// Date: (N/A)
// Version: (N/A)
// Availability: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control
//
// Title: Model Querying - Basics | Sequelize
// Author: Sequelize
// Date: (N/A)
// Version: Sequelize 6.37.8
// Availability: https://sequelize.org/docs/v6/core-concepts/model-querying-basics/
