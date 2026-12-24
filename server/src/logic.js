export const AREAS = ['Kota Tangerang', 'Tangkab', 'Serci']
export const CAR_TYPES = ['Avanza', 'Xenia']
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
