const express = require('express')
const { User } = require('../models/index.cjs')
const { signJwt } = require('../utils/jwt.cjs')

const router = express.Router()

router.post('/dev-admin-token', async (_req, res, next) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({ message: 'Not found.' })
  }

  try {
    const admin = await User.findOne({ where: { role: 'admin' }, order: [['user_id', 'ASC']] })
    if (!admin) {
      return res.status(503).json({
        message: 'No admin user exists. Run npm run db:seed before requesting a demo token.',
      })
    }

    const token = signJwt({
      sub: String(admin.user_id),
      role: 'admin',
      email: admin.email,
    })

    return res.json({
      token,
      admin: {
        user_id: admin.user_id,
        name: admin.name,
        email: admin.email,
      },
      note: 'Development-only token endpoint. Disabled when NODE_ENV=production.',
    })
  } catch (error) {
    return next(error)
  }
})

module.exports = router
