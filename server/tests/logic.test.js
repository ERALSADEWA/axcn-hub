import test from 'node:test'
import assert from 'node:assert/strict'
import { canManageArea, isStaff, validateField, validatePassengers } from '../src/logic.js'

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
