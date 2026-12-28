import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { d1 } from '../d1.js'
import { authenticate, requireRole } from '../auth.js'
import { CAR_TYPES, canManageArea, validateField } from '../logic.js'

export const membersRouter = Router()

// Wajib login (peran apa pun) supaya direktori tidak bisa diambil langsung
// dari API oleh pengunjung anonim, selaras dengan direktori yang memang
// disembunyikan dari pengunjung di frontend.
membersRouter.get('/members', authenticate(true), async (req, res, next) => {
  try {
    const rows = await d1('SELECT name, area, car FROM members ORDER BY rowid')
    res.json(rows)
  } catch (error) {
    next(error)
  }
})

// Khusus Superadmin: anggota yang belum punya akun, dengan ID internal
// (memberId) yang dibutuhkan POST /register — ID ini sengaja tidak pernah
// diekspos lewat GET /members yang publik/direktori biasa.
membersRouter.get('/unlinked-members', authenticate(true), requireRole('admin'), async (req, res, next) => {
  try {
    const rows = await d1(
      `SELECT m.id, m.name, m.area, m.car FROM members m
       LEFT JOIN accounts a ON a.member_id = m.id
       WHERE a.id IS NULL
       ORDER BY m.rowid`,
    )
    res.json(rows)
  } catch (error) {
    next(error)
  }
})

membersRouter.post('/members', authenticate(true), requireRole('admin', 'korwil'), async (req, res, next) => {
  try {
    const { name, area, car } = req.body ?? {}
    const cleanName = validateField(name)
    if (!cleanName) return res.status(400).json({ error: 'Periksa isian nama.' })
    if (!canManageArea(req.account, area)) return res.status(403).json({ error: 'Akses ditolak.' })
    if (!CAR_TYPES.includes(car)) return res.status(400).json({ error: 'Mobil tidak dikenal.' })

    if (car === 'Ertiga' && process.env.AXCN_STAFF_PROFILES !== '1')
      return res.status(409).json({ error: 'Pilihan Ertiga menunggu pembaruan data anggota.' })

    const id = 'member-' + randomUUID()
    await d1('INSERT INTO members (id, name, area, car) VALUES (?, ?, ?, ?)', [id, cleanName, area, car])
    res.status(201).json({ ok: true })
  } catch (error) {
    next(error)
  }
})
