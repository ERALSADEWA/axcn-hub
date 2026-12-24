import test from 'node:test'
import assert from 'node:assert/strict'

process.env.JWT_SECRET ??= 'kunci-uji-tidak-untuk-produksi'

const { hashPassword, verifyPassword, signToken } = await import('../src/auth.js')
const jwt = (await import('jsonwebtoken')).default

test('Sandi di-hash dan bisa diverifikasi, bukan disimpan apa adanya', async () => {
  const hash = await hashPassword('Axcn12345')
  assert.notEqual(hash, 'Axcn12345')
  assert.equal(await verifyPassword('Axcn12345', hash), true)
  assert.equal(await verifyPassword('salah', hash), false)
})

test('Token berisi peran dan wilayah untuk dipakai middleware otorisasi', () => {
  const token = signToken({ accountId: '1', role: 'korwil', area: 'Serci' })
  const decoded = jwt.verify(token, process.env.JWT_SECRET)
  assert.equal(decoded.role, 'korwil')
  assert.equal(decoded.area, 'Serci')
})
