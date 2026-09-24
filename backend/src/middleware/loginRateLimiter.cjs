const rateLimit = require('express-rate-limit')

const adminLoginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      message:
        'Too many failed login attempts. Please try again in 15 minutes.',
    })
  },
})

module.exports = {
  adminLoginRateLimiter,
}
