const express = require('express')

const { login } = require('../controllers/authController.cjs')
const {
  adminLoginRateLimiter,
} = require('../middleware/loginRateLimiter.cjs')

const router = express.Router()

router.post('/login', adminLoginRateLimiter, login)

module.exports = router