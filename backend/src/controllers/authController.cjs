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
      sameSite: 'strict',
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

module.exports = {
  login,
}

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
