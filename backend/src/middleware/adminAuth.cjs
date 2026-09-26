const { verifyJwt } = require('../utils/jwt.cjs')

function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization || ''
  const [scheme, token] = authHeader.split(' ')

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Admin authentication required.' })
  }

  try {
    const payload = verifyJwt(token)
    if (payload.role !== 'admin') {
      return res.status(403).json({ message: 'Admin role required.' })
    }

    req.admin = {
      user_id: Number(payload.sub),
      role: payload.role,
      email: payload.email,
    }
    return next()
  } catch (error) {
    return res.status(401).json({ message: error.message })
  }
}

module.exports = { requireAdmin }
