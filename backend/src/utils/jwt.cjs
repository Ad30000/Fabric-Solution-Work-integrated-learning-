const crypto = require('crypto')

function base64url(value) {
  return Buffer.from(value).toString('base64url')
}

function durationSeconds(value) {
  const match = String(value || '').trim().match(/^(\d+)(s|m|h|d)?$/i)
  if (!match) return 3600
  const amount = Number(match[1])
  const unit = (match[2] || 's').toLowerCase()
  const multiplier = { s: 1, m: 60, h: 3600, d: 86400 }[unit]
  return amount * multiplier
}

function signJwt(payload, options = {}) {
  const secret = process.env.JWT_SECRET
  if (!secret) throw new Error('JWT_SECRET is not configured')

  const now = Math.floor(Date.now() / 1000)
  const expiresIn = Number(
    options.expiresInSeconds || durationSeconds(process.env.JWT_EXPIRES_IN || '1h')
  )
  const header = { alg: 'HS256', typ: 'JWT' }
  const body = { ...payload, iat: now, exp: now + expiresIn }
  const encodedHeader = base64url(JSON.stringify(header))
  const encodedBody = base64url(JSON.stringify(body))
  const unsigned = `${encodedHeader}.${encodedBody}`
  const signature = crypto
    .createHmac('sha256', secret)
    .update(unsigned)
    .digest('base64url')

  return `${unsigned}.${signature}`
}

function verifyJwt(token) {
  const secret = process.env.JWT_SECRET
  if (!secret) throw new Error('JWT_SECRET is not configured')

  const parts = String(token || '').split('.')
  if (parts.length !== 3) throw new Error('Invalid token')

  const [encodedHeader, encodedBody, signature] = parts
  const unsigned = `${encodedHeader}.${encodedBody}`
  const expected = crypto
    .createHmac('sha256', secret)
    .update(unsigned)
    .digest('base64url')

  const expectedBuffer = Buffer.from(expected)
  const signatureBuffer = Buffer.from(signature)
  if (
    expectedBuffer.length !== signatureBuffer.length ||
    !crypto.timingSafeEqual(expectedBuffer, signatureBuffer)
  ) {
    throw new Error('Invalid token signature')
  }

  const header = JSON.parse(Buffer.from(encodedHeader, 'base64url').toString())
  if (header.alg !== 'HS256') throw new Error('Unsupported token algorithm')

  const payload = JSON.parse(Buffer.from(encodedBody, 'base64url').toString())
  const now = Math.floor(Date.now() / 1000)
  if (payload.exp && payload.exp <= now) throw new Error('Token expired')

  return payload
}

module.exports = { signJwt, verifyJwt }
