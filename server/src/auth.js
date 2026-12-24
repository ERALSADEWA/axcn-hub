import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

const COOKIE_NAME = 'axcn_token'

export function hashPassword(password) {
  return bcrypt.hash(password, 10)
}

export function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash)
}

// 30 hari terlalu lama untuk token yang tidak bisa dicabut sebelum
// kedaluwarsa (tidak ada daftar token yang diblokir di server) — 7 hari
// mengurangi jendela waktu kalau token bocor, tanpa terlalu sering
// memaksa login ulang untuk tugas kuliah ini.
const SESSION_DURATION = '7d'
const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

export function signToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: SESSION_DURATION })
}

// Frontend (GitHub Pages) dan backend (Vercel) beda domain, jadi cookie
// harus sameSite:'none' + secure:true (keduanya WAJIB dipasang bersamaan,
// kalau tidak browser menolak mengirim cookie-nya lintas domain) begitu
// berjalan di produksi. Di localhost tetap 'lax' karena 'none' butuh
// HTTPS, yang tidak ada di http://localhost.
const crossSite = process.env.NODE_ENV === 'production'

export function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: crossSite,
    sameSite: crossSite ? 'none' : 'lax',
    maxAge: SESSION_MAX_AGE_MS,
  })
}

export function clearAuthCookie(res) {
  // Atribut harus sama persis dengan setAuthCookie, kalau tidak browser
  // menganggapnya cookie yang berbeda dan tidak menghapus yang asli.
  res.clearCookie(COOKIE_NAME, { secure: crossSite, sameSite: crossSite ? 'none' : 'lax' })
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
