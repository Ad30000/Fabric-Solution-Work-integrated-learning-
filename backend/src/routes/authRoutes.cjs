const express = require('express')

const { login, logout, me } = require('../controllers/authController.cjs')
const {
  adminLoginRateLimiter,
} = require('../middleware/loginRateLimiter.cjs')

const router = express.Router()

router.post('/login', adminLoginRateLimiter, login)
router.post('/logout', logout)
router.get('/me', me)


module.exports = router