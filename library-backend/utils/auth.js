const crypto = require('crypto')
const jwt = require('jsonwebtoken')
const User = require('../models/user')
const { getJwtSecret, JWT_EXPIRES_IN } = require('./config')

const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD || 'secret'

const signToken = (user) => {
  return jwt.sign(
    { username: user.username, id: user._id.toString() },
    getJwtSecret(),
    { expiresIn: JWT_EXPIRES_IN },
  )
}

const extractBearerToken = (auth) => {
  if (typeof auth !== 'string' || !auth.startsWith('Bearer ')) {
    return null
  }
  const token = auth.slice(7).trim()
  return token || null
}

const getUserFromAuthHeader = async (auth) => {
  const token = extractBearerToken(auth)
  if (!token) {
    return null
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret())
    if (!decoded || typeof decoded !== 'object' || !decoded.id) {
      return null
    }
    return await User.findById(decoded.id)
  } catch {
    return null
  }
}

const hashPassword = (password) => {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

const timingSafeStringEqual = (a, b) => {
  const bufA = Buffer.from(a, 'utf8')
  const bufB = Buffer.from(b, 'utf8')
  if (bufA.length !== bufB.length) {
    return false
  }
  return crypto.timingSafeEqual(bufA, bufB)
}

const verifyPassword = (password, user) => {
  if (!user || typeof password !== 'string') {
    return false
  }

  if (typeof user.passwordHash === 'string' && user.passwordHash.includes(':')) {
    const [salt, storedHash] = user.passwordHash.split(':')
    if (!salt || !storedHash) {
      return false
    }
    const derived = crypto.scryptSync(password, salt, 64)
    const stored = Buffer.from(storedHash, 'hex')
    if (derived.length !== stored.length) {
      return false
    }
    return crypto.timingSafeEqual(derived, stored)
  }

  return timingSafeStringEqual(password, DEMO_PASSWORD)
}

module.exports = {
  signToken,
  extractBearerToken,
  getUserFromAuthHeader,
  hashPassword,
  verifyPassword,
}
