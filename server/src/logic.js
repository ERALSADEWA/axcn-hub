export const AREAS = ['Kota Tangerang', 'Tangkab', 'Serci']
export const CAR_TYPES = ['Avanza', 'Xenia', 'Ertiga']
export const ROLES = ['member', 'korwil', 'admin']

export function isStaff(role) {
  return role === 'admin' || role === 'korwil'
}

// admin boleh mengelola semua wilayah; korwil hanya wilayahnya sendiri.
export function canManageArea(account, area) {
  if (!AREAS.includes(area)) return false
  if (account.role === 'admin') return true
  if (account.role === 'korwil') return account.area === area
  return false
}

export function validateField(value, max = 80) {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed || trimmed.length > max) return null
  return trimmed
}

export function validatePassengers(value) {
  if (value === '' || value === undefined || value === null) return null
  const passengers = Number(value)
  if (!Number.isInteger(passengers) || passengers < 0 || passengers > 6) return null
  return passengers
}

// ID login dan email dinormalisasi sama persis dengan frontend (lowercase +
// trim) supaya keunikannya konsisten dan login tidak case-sensitive.
export function normalizeIdentifier(value) {
  if (typeof value !== 'string') return ''
  return value.trim().toLowerCase()
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateEmail(value) {
  const normalized = normalizeIdentifier(value)
  if (!normalized || normalized.length > 254 || !EMAIL_PATTERN.test(normalized)) return null
  return normalized
}

export function validateLogin(value) {
  const normalized = normalizeIdentifier(value)
  if (!normalized || normalized.length > 80) return null
  return normalized
}

// bcrypt diam-diam memotong sandi di atas 72 byte UTF-8 tanpa error — dua
// sandi berbeda yang sama-sama panjang dengan awalan 72-byte identik akan
// menghasilkan hash yang sama persis kalau batas atas ini tidak diperiksa.
export function validatePassword(password) {
  if (typeof password !== 'string') return false
  if (password.length < 8) return false
  return Buffer.byteLength(password, 'utf8') <= 72
}
