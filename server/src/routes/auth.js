import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { d1, d1One } from '../d1.js'
import {
  authenticate,
  clearAuthCookie,
  hashPassword,
  requireRole,
  setAuthCookie,
  signToken,
  verifyPassword,
} from '../auth.js'

export const authRouter = Router()

// Membatasi percobaan login (brute-force). Catatan: penyimpanannya di
// memori proses, jadi di Vercel (serverless) batasnya per instance yang
// sedang hangat, bukan global lintas semua instance — cukup untuk tugas
// ini, tapi produksi sungguhan sebaiknya pakai store eksternal (mis. Redis).
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Terlalu banyak percobaan masuk. Coba lagi dalam beberapa menit.' },
})

// Hanya Superadmin yang boleh membuat akun untuk anggota, menggantikan
// pendaftaran mandiri.
authRouter.post('/register', authenticate(true), requireRole('admin'), async (req, res, next) => {
  try {
    const { memberId, login, email, password } = req.body ?? {}
    if (
      typeof memberId !== 'string' ||
      typeof login !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      password.length < 8
    ) {
      return res.status(400).json({ error: 'Lengkapi semua isian; sandi minimal 8 karakter.' })
    }

    const member = await d1One('SELECT id FROM members WHERE id = ?', [memberId])
    if (!member) return res.status(404).json({ error: 'Anggota tidak ditemukan.' })

    const existing = await d1One('SELECT id FROM accounts WHERE member_id = ? OR login = ? OR email = ?', [
      memberId,
      login,
      email,
    ])
    if (existing) return res.status(409).json({ error: 'Akun untuk anggota, login, atau email ini sudah ada.' })

    const id = randomUUID()
    const passwordHash = await hashPassword(password)
    await d1(
      'INSERT INTO accounts (id, member_id, login, email, password_hash, role) VALUES (?, ?, ?, ?, ?, ?)',
      [id, memberId, login, email, passwordHash, 'member'],
    )
    res.status(201).json({ ok: true })
  } catch (error) {
    next(error)
  }
})

authRouter.post('/login', loginLimiter, async (req, res, next) => {
  try {
    const { identifier, password } = req.body ?? {}
    if (typeof identifier !== 'string' || typeof password !== 'string')
      return res.status(400).json({ error: 'Isi nama lengkap, ID, atau email, beserta sandi.' })
    const value = identifier.trim().toLowerCase()
    if (!value) return res.status(400).json({ error: 'Isi nama lengkap, ID, atau email, beserta sandi.' })

    // Bisa masuk pakai login (ID), email, atau nama lengkap. Nama bisa
    // kembar antar anggota, jadi kalau cocok lebih dari satu akun, tolak
    // dan minta pakai ID/email supaya tidak salah masuk ke akun orang lain.
    const rows = await d1(
      `SELECT a.id as account_id, a.password_hash, a.role, m.id as member_id, m.name, m.area, m.car,
              a.login, a.email
       FROM accounts a JOIN members m ON m.id = a.member_id
       WHERE LOWER(a.login) = ? OR LOWER(a.email) = ? OR LOWER(m.name) = ?`,
      [value, value, value],
    )
    if (rows.length > 1)
      return res.status(409).json({ error: 'Nama ini dipakai lebih dari satu akun. Masuk pakai ID atau email.' })

    const row = rows[0]
    const valid = row && (await verifyPassword(password, row.password_hash))
    if (!valid) return res.status(401).json({ error: 'Nama/ID/email atau sandi salah.' })

    const payload = {
      accountId: row.account_id,
      memberId: row.member_id,
      role: row.role,
      area: row.area,
      car: row.car,
      name: row.name,
      login: row.login,
      email: row.email,
    }
    setAuthCookie(res, signToken(payload))
    res.json({ ok: true })
  } catch (error) {
    next(error)
  }
})

authRouter.post('/logout', (req, res) => {
  clearAuthCookie(res)
  res.json({ ok: true })
})

authRouter.get('/profile', authenticate(true), (req, res) => {
  const { role, area, car, name, login, email } = req.account
  res.json({ korwil: role === 'korwil', role, area, car, name, login, email })
})

// Admin menaikkan peran anggota yang sudah mendaftar akun sendiri
// (menggantikan pembuatan akun manual di demo.js).
authRouter.post('/promote', authenticate(true), async (req, res, next) => {
  try {
    if (req.account.role !== 'admin') return res.status(403).json({ error: 'Akses ditolak.' })
    const { memberId, role } = req.body ?? {}
    if (!['member', 'korwil', 'admin'].includes(role))
      return res.status(400).json({ error: 'Peran tidak dikenal.' })
    const account = await d1One('SELECT id FROM accounts WHERE member_id = ?', [memberId])
    if (!account) return res.status(404).json({ error: 'Anggota ini belum mendaftar akun.' })
    await d1('UPDATE accounts SET role = ? WHERE member_id = ?', [role, memberId])
    res.json({ ok: true })
  } catch (error) {
    next(error)
  }
})
