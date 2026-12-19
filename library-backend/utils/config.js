const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://localhost:27017/library'

const PORT = Number(process.env.PORT) || 4000
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h'

const getJwtSecret = () => {
  if (process.env.JWT_SECRET) {
    return process.env.JWT_SECRET
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable must be set in production')
  }
  return 'development-secret'
}

const getCorsOptions = () => {
  const origin = process.env.CORS_ORIGIN
  if (!origin) {
    return undefined
  }
  const origins = origin
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
  return { origin: origins.length === 1 ? origins[0] : origins }
}

module.exports = {
  MONGODB_URI,
  PORT,
  JWT_EXPIRES_IN,
  getJwtSecret,
  getCorsOptions,
}
