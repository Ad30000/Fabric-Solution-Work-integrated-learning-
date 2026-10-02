const express = require('express')

const { login, logout } = require('../controllers/authController.cjs')
const {
  adminLoginRateLimiter,
} = require('../middleware/loginRateLimiter.cjs')

const router = express.Router()

router.post('/login', adminLoginRateLimiter, login)
router.post('/logout', logout)


module.exports = router