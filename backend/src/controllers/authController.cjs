const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const { User } = require('../models/index.cjs')

const login = async (req, res, next) => {
  try {
    const { password } = req.body

    if (!password) {
      return res.status(400).json({
        message: 'Password is required',
      })
    }

    // ===== TEMPORARY DEV BYPASS =====
    // Remove this block before production. Disabled when NODE_ENV=production.
    // Sprint 3: the token now carries a REAL admin user_id when one exists in
    // the database, because inventory adjustments and order status history
    // store the admin's id as a foreign key.
    if (password === 'admin123' && process.env.NODE_ENV !== 'production') {
      const devAdmin = await User.findOne({
        where: { role: 'admin' },
        order: [['user_id', 'ASC']],
      }).catch(() => null)

      const devUser = devAdmin
        ? { user_id: devAdmin.user_id, name: devAdmin.name, email: devAdmin.email }
        : { user_id: 1, name: 'Admin', email: 'admin@kzn.com' }

      const token = jwt.sign(
        { user_id: devUser.user_id, role: 'admin', email: devUser.email },
        process.env.JWT_SECRET || 'devsecret',
        { expiresIn: '1h' }
      )

      res.cookie('token', token, {
        httpOnly: true,
        secure: false,          // must be false for localhost
        sameSite: 'lax',        // 'strict' can break localhost dev
        maxAge: 60 * 60 * 1000,
      })

      return res.json({
        message: 'Login successful',
        user: { user_id: devUser.user_id, name: devUser.name, role: 'admin' },
      })
    }
    // // ===== END TEMP BYPASS =====

    const user = await User.findOne({
      where: { role: 'admin' },
    })

    if (!user) {
      return res.status(401).json({
        message: 'Invalid password',
      })
    }

    //Adam. E,(N/A)
    const passwordMatches = await bcrypt.compare(
      password,
      user.password_hash
    )

    if (!passwordMatches) {
      return res.status(401).json({
        message: 'Invalid password',
      })
    }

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

    //MDN,(N/A)
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 1000,
    })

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

const logout = (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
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

    return res.json({ user })
  } catch (err) {
    return res.status(401).json({ message: 'Invalid token' })
  }
}

module.exports = { login, logout, me }


// Title: Secure cookie configuration
// Author: Mdn
// Date: (N/A)
// Version: 1
// Availability: https://developer.mozilla.org/en-US/docs/Web/Security/Practical_implementation_guides/Cookies 

// Title: Hello-INSY7314
// Author: Adam. E
// Date: (N/A)
// Version: 1
// Availability: https://github.com/INSY7314-2026-EMDBN/Hello-INSY7314.git
