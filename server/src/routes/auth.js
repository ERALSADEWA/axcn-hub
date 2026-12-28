import { profileSource, profileResponse } from '../profiles.js'
import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { d1, d1One } from '../d1.js'
import { validateEmail, validateLogin, validatePassword } from '../logic.js'
import { createRateLimiter } from '../rateLimiter.js'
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

// Membatasi percobaan login (brute-force). Otomatis terdistribusi
// (Upstash Redis) kalau env var-nya ada, kalau belum fallback ke memori
// proses — lihat src/rateLimiter.js.
const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  keyPrefix: 'login',
  message: { error: 'Terlalu banyak percobaan masuk. Coba lagi dalam beberapa menit.' },
})

// Hanya Superadmin yang boleh membuat akun untuk anggota, menggantikan
// pendaftaran mandiri.
authRouter.post('/register', authenticate(true), requireRole('admin'), async (req, res, next) => {
  try {
    const { memberId } = req.body ?? {}
    // Login dan email dinormalisasi (trim + lowercase) sebelum disimpan
    // dan sebelum dicek keunikannya, supaya "AX-001" dan "ax-001" dianggap
    // akun yang sama — samain persis dengan normalisasi di frontend.
    const login = validateLogin(req.body?.login)
    const email = validateEmail(req.body?.email)
    const password = req.body?.password
    if (typeof memberId !== 'string' || !login || !email || !validatePassword(password)) {
      return res
        .status(400)
        .json({ error: 'Periksa ID dan email; sandi 8–72 byte (emoji bisa memakai beberapa byte).' })
    }

    const member = await d1One('SELECT id FROM members WHERE id = ?', [memberId])
    if (!member) return res.status(404).json({ error: 'Anggota tidak ditemukan.' })

    const existing = await d1One(
      'SELECT id FROM accounts WHERE member_id = ? OR LOWER(login) = ? OR LOWER(email) = ?',
      [memberId, login, email],
    )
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
      `SELECT a.id as account_id, a.password_hash, a.token_version
       FROM accounts a JOIN ${profileSource()} m ON m.id = a.member_id
       WHERE (m.kind='member' OR (m.kind='staff' AND a.role='admin')) AND (LOWER(a.login) = ? OR LOWER(a.email) = ? OR LOWER(m.name) = ?)`,
      [value, value, value],
    )
    if (rows.length > 1)
      return res.status(409).json({ error: 'Nama ini dipakai lebih dari satu akun. Masuk pakai ID atau email.' })

    const row = rows[0]
    const valid = row && (await verifyPassword(password, row.password_hash))
    if (!valid) return res.status(401).json({ error: 'Nama/ID/email atau sandi salah.' })

    // Payload JWT sengaja minimal (hanya identitas + versi token). Peran,
    // wilayah, dsb selalu diambil ulang dari D1 di authenticate() — lihat
    // catatan di src/auth.js.
    setAuthCookie(res, signToken({ accountId: row.account_id, tokenVersion: row.token_version }))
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
  res.json(profileResponse(req.account))
})

// Menaikkan token_version mencabut semua sesi lama akun ini (termasuk di
// perangkat lain) sekaligus — lalu sesi yang baru saja ganti sandi diberi
// token baru di bawah supaya pengguna tidak ikut ter-logout.
authRouter.post('/change-password', authenticate(true), async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body ?? {}
    if (typeof currentPassword !== 'string' || !validatePassword(newPassword))
      return res.status(400).json({ error: 'Periksa sandi saat ini dan sandi baru (8–72 byte).' })

    const row = await d1One('SELECT password_hash FROM accounts WHERE id = ?', [req.account.accountId])
    if (!row || !(await verifyPassword(currentPassword, row.password_hash)))
      return res.status(401).json({ error: 'Sandi saat ini salah.' })

    const newHash = await hashPassword(newPassword)
    await d1(
      'UPDATE accounts SET password_hash = ?, token_version = token_version + 1 WHERE id = ?',
      [newHash, req.account.accountId],
    )
    const updated = await d1One('SELECT token_version FROM accounts WHERE id = ?', [req.account.accountId])
    setAuthCookie(res, signToken({ accountId: req.account.accountId, tokenVersion: updated.token_version }))
    res.json({ ok: true })
  } catch (error) {
    next(error)
  }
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
