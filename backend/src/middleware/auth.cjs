const jwt = require('jsonwebtoken')

const authenticate = (req, res, next) => {
  try {
    const token = req.cookies.token

    if (!token) {
      return res.status(401).json({
        message: 'Authentication required',
      })
    }
    //Adam. E,(N/A)
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    req.user = decoded

    next()
  } catch (error) {
    return res.status(401).json({
      message: 'Invalid or expired token',
    })
  }
}

module.exports = {
  authenticate,
}

// Title: Hello-INSY7314
// Author: Adam. E
// Date: (N/A)
// Version: 1
// Availability: https://github.com/INSY7314-2026-EMDBN/Hello-INSY7314.git