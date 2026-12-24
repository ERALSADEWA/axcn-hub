import test from 'node:test'
import assert from 'node:assert/strict'
import {
  canManageArea,
  isStaff,
  normalizeIdentifier,
  validateEmail,
  validateField,
  validateLogin,
  validatePassengers,
  validatePassword,
} from '../src/logic.js'

test('Hanya admin dan korwil yang staf', () => {
  assert.equal(isStaff('admin'), true)
  assert.equal(isStaff('korwil'), true)
  assert.equal(isStaff('member'), false)
})

test('Admin bisa kelola semua wilayah, korwil hanya wilayahnya sendiri', () => {
  const admin = { role: 'admin', area: 'Tangkab' }
  const korwilTangerang = { role: 'korwil', area: 'Kota Tangerang' }
  assert.equal(canManageArea(admin, 'Serci'), true)
  assert.equal(canManageArea(korwilTangerang, 'Kota Tangerang'), true)
  assert.equal(canManageArea(korwilTangerang, 'Serci'), false)
  assert.equal(canManageArea(admin, 'Wilayah Tidak Ada'), false)
})

test('Isian teks dibersihkan dan dibatasi panjangnya', () => {
  assert.equal(validateField('  Raka Pradana  '), 'Raka Pradana')
  assert.equal(validateField(''), null)
  assert.equal(validateField('   '), null)
  assert.equal(validateField('x'.repeat(81)), null)
  assert.equal(validateField('x'.repeat(80)), 'x'.repeat(80))
  assert.equal(validateField(42), null)
})

test('Jumlah penumpang touring 0-6, selain itu ditolak', () => {
  assert.equal(validatePassengers('3'), 3)
  assert.equal(validatePassengers(0), 0)
  assert.equal(validatePassengers(''), null)
  assert.equal(validatePassengers('7'), null)
  assert.equal(validatePassengers('-1'), null)
  assert.equal(validatePassengers('abc'), null)
})

test('ID login dan email dinormalisasi (trim + lowercase)', () => {
  assert.equal(normalizeIdentifier('  AX-001  '), 'ax-001')
  assert.equal(validateLogin('  AX-001  '), 'ax-001')
  assert.equal(validateLogin(''), null)
  assert.equal(validateLogin('x'.repeat(81)), null)
  assert.equal(validateEmail(' Opung@Example.COM '), 'opung@example.com')
  assert.equal(validateEmail('bukan-email'), null)
  assert.equal(validateEmail('a@b.com'.padStart(260, 'a')), null)
})

test('Sandi 8-72 byte, bcrypt diam-diam memotong di atas itu', () => {
  assert.equal(validatePassword('pendek1'), false)
  assert.equal(validatePassword('Axcn12345'), true)
  assert.equal(validatePassword('a'.repeat(72)), true)
  assert.equal(validatePassword('a'.repeat(73)), false)
  // emoji 4 byte UTF-8: 18 emoji = 72 byte, pas di batas
  assert.equal(validatePassword('😀'.repeat(18)), true)
  assert.equal(validatePassword('😀'.repeat(19)), false)
  assert.equal(validatePassword(12345678), false)
})
