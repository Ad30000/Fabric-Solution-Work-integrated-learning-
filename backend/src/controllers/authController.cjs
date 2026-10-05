const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const { User } = require('../models/index.cjs')

// Admin sessions last 1 hour of inactivity: login issues the cookie and every
// successful GET /api/admin/me (called while the admin is active) renews it.
const SESSION_MS = 60 * 60 * 1000

function issueSession(res, user) {
  const token = jwt.sign(
    {
      user_id: user.user_id,
      role: user.role,
      email: user.email,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: '1h',
    }
  )

  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: SESSION_MS,
  })
}

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {}

    if (
      typeof email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof password !== 'string' ||
      password.length < 8
    ) {
      return res.status(400).json({
        message: 'A valid email and password of at least 8 characters are required',
      })
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        message: 'Authentication service is not configured',
      })
    }

    const user = await User.findOne({
      where: { email: email.trim().toLowerCase(), role: 'admin' },
    })

    if (!user) {
      return res.status(401).json({
        message: 'Invalid email or password',
      })
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.password_hash
    )

    if (!passwordMatches) {
      return res.status(401).json({
        message: 'Invalid email or password',
      })
    }

    issueSession(res, user)

    return res.json({
      message: 'Login successful',
      user: {
        user_id: user.user_id,
        name: user.name,
        role: user.role,
      },
    })
  } catch (error) {
    next(error)
  }
}

// Sprint 4 removed these, but the admin UI still calls them:
// POST /api/admin/logout (Logout buttons) and GET /api/admin/me (session check)
const logout = (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
  })
  return res.json({ message: 'Logged out' })
}

const me = async (req, res) => {
  try {
    const token = req.cookies?.token

    if (!token) {
      return res.status(401).json({ message: 'Not authenticated' })
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    if (decoded.role !== 'admin') {
      return res.status(403).json({ message: 'Not an admin' })
    }

    const user = await User.findByPk(decoded.user_id, {
      attributes: ['user_id', 'name', 'email', 'role'],
    })

    if (!user) {
      return res.status(401).json({ message: 'User not found' })
    }

    // Sliding session: an active admin stays signed in
    issueSession(res, user)
    return res.json({ user })
  } catch {
    return res.status(401).json({ message: 'Invalid token' })
  }
}

module.exports = {
  login,
  logout,
  me,
}
