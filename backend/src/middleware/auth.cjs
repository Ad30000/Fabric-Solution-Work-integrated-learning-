const jwt = require('jsonwebtoken')

// Reads the JWT from the httpOnly `token` cookie (set by admin login) or,
// as a fallback, from an `Authorization: Bearer <token>` header (handy for
// Postman / scripts / tests).
function extractToken(req) {
  if (req.cookies?.token) return req.cookies.token

  const [scheme, token] = String(req.headers.authorization || '').split(' ')
  if (scheme === 'Bearer' && token) return token

  return null
}

const authenticate = (req, res, next) => {
  try {
    const token = extractToken(req)

    if (!token) {
      return res.status(401).json({
        message: 'Authentication required',
      })
    }
    //Adam. E,(N/A)
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    req.user = {
      ...decoded,
      // Normalise: older tokens may carry the id in `sub`
      user_id: Number(decoded.user_id ?? decoded.sub),
    }

    next()
  } catch (error) {
    return res.status(401).json({
      message: 'Invalid or expired token',
    })
  }
}

module.exports = {
  authenticate,
  extractToken,
}

// Title: Hello-INSY7314
// Author: Adam. E
// Date: (N/A)
// Version: 1
// Availability: https://github.com/INSY7314-2026-EMDBN/Hello-INSY7314.git
