import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { d1 } from '../d1.js'
import { authenticate, requireRole } from '../auth.js'
import { CAR_TYPES, canManageArea, validateField } from '../logic.js'

export const membersRouter = Router()

membersRouter.get('/members', async (req, res, next) => {
  try {
    const rows = await d1('SELECT name, area, car FROM members ORDER BY rowid')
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

    const id = 'member-' + randomUUID()
    await d1('INSERT INTO members (id, name, area, car) VALUES (?, ?, ?, ?)', [id, cleanName, area, car])
    res.status(201).json({ ok: true })
  } catch (error) {
    next(error)
  }
})
