import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

const COOKIE_NAME = 'axcn_token'

export function hashPassword(password) {
  return bcrypt.hash(password, 10)
}

export function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash)
}

export function signToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '30d' })
}

export function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 30 * 24 * 60 * 60 * 1000,
  })
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME)
}

// required=true: tolak permintaan tanpa sesi valid (401).
// required=false: lanjut dengan req.account=null (dipakai endpoint publik
// yang tampilannya sedikit berbeda untuk pengguna yang sudah masuk, mis.
// status "liked"/"registered").
export function authenticate(required) {
  return (req, res, next) => {
    const token = req.cookies?.[COOKIE_NAME] || req.headers.authorization?.replace('Bearer ', '')
    if (!token) {
      if (required) return res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' })
      req.account = null
      return next()
    }
    try {
      req.account = jwt.verify(token, process.env.JWT_SECRET)
      next()
    } catch {
      if (required) return res.status(401).json({ error: 'Sesi tidak valid, silakan masuk kembali.' })
      req.account = null
      next()
    }
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.account || !roles.includes(req.account.role))
      return res.status(403).json({ error: 'Akses ditolak.' })
    next()
  }
}
