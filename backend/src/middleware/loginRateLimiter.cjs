const { rateLimit, ipKeyGenerator } = require('express-rate-limit')

// Render (behind Cloudflare) and the static site's /api rewrite add proxy
// hops, so req.ip can be the same for many visitors. Limiting on IP alone
// could let a few failed attempts lock EVERY admin out. Limits therefore
// combine the best available client IP with the account / order targeted.
function clientIp(req) {
  const ip =
    req.get('true-client-ip') ||
    req.get('cf-connecting-ip') ||
    req.ip ||
    '0.0.0.0'
  // Groups IPv6 addresses by subnet so one device can't rotate addresses
  return ipKeyGenerator(ip)
}

const json429 = (message) => (req, res) => res.status(429).json({ message })

//Adam. E,(N/A)
// 5 failed logins per account (and IP) per 15 minutes
const adminLoginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) =>
    `login:${String(req.body?.email || '').trim().toLowerCase()}:${clientIp(req)}`,
  validate: { keyGeneratorIpFallback: false, xForwardedForHeader: false },
  handler: json429('Too many failed login attempts. Please try again in 15 minutes.'),
})

// Order tracking: 10 wrong guesses per order number per 15 minutes,
// so emails cannot be brute-forced for a given order
const orderTrackingRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) =>
    `track:${String(req.body?.order || '').trim().toUpperCase().replace(/^#?ORD-?0*/, '')}`,
  validate: { keyGeneratorIpFallback: false, xForwardedForHeader: false },
  handler: json429('Too many attempts for this order. Please try again in 15 minutes.'),
})

// POPIA request form: 5 submissions per IP per hour (stops spam/abuse)
const privacyRequestRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => `privacy:${clientIp(req)}`,
  validate: { keyGeneratorIpFallback: false, xForwardedForHeader: false },
  handler: json429('Too many requests. Please try again later or email us.'),
})

module.exports = {
  adminLoginRateLimiter,
  orderTrackingRateLimiter,
  privacyRequestRateLimiter,
  clientIp,
}

// Title: Hello-INSY7314
// Author: Adam. E
// Date: (N/A)
// Version: 1
// Availability: https://github.com/INSY7314-2026-EMDBN/Hello-INSY7314.git

// References (Sprint 4 updates)
//
// Title: express-rate-limit
// Author: Nathan Friedly and contributors
// Date: (N/A)
// Version: 8.7.0
// Availability: https://github.com/express-rate-limit/express-rate-limit
//
// Title: Configuration (keyGenerator, ipKeyGenerator)
// Author: express-rate-limit
// Date: (N/A)
// Version: 8.7.0
// Availability: https://express-rate-limit.mintlify.app/reference/configuration
//
// Title: Blocking Brute Force Attacks
// Author: OWASP Foundation
// Date: (N/A)
// Version: (N/A)
// Availability: https://community.owasp.org/controls/Blocking_Brute_Force_Attacks
//
// Title: Authentication - OWASP Cheat Sheet Series
// Author: OWASP Foundation
// Date: (N/A)
// Version: (N/A)
// Availability: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
