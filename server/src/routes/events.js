import {activityRouter} from './activities.js'
import { Router } from 'express'
import { d1, d1One } from '../d1.js'
import { authenticate } from '../auth.js'
import { validatePassengers } from '../logic.js'

// Aktifkan hanya setelah migrasi kegiatan 006 selesai.
const legacy = Router()
export const eventsRouter = process.env.AXCN_EVENTS_V2 === '1' ? activityRouter : legacy

// Bentuk respons harus cocok dengan yang dibaca src/Events.jsx:
// {id, name, type, date, time, place, required, extra, registered}.
legacy.get('/events', authenticate(false), async (req, res, next) => {
  try {
    const events = await d1('SELECT id, name, type, date, time, place, required, extra FROM events ORDER BY date')
    let registeredIds = new Set()
    if (req.account) {
      const rows = await d1('SELECT event_id FROM registrations WHERE account_id = ?', [req.account.accountId])
      registeredIds = new Set(rows.map((r) => r.event_id))
    }
    res.json(
      events.map((e) => ({
        ...e,
        required: !!e.required,
        extra: !!e.extra,
        registered: registeredIds.has(e.id),
      })),
    )
  } catch (error) {
    next(error)
  }
})

legacy.post('/registrations', authenticate(true), async (req, res, next) => {
  if (req.account.staffOnly) return res.status(403).json({error:'Pendaftaran hanya untuk anggota.'})
  try {
    const event = await d1One('SELECT id, extra FROM events WHERE id = ?', [req.body?.id])
    if (!event) return res.status(404).json({ error: 'Acara tidak ditemukan.' })

    const existing = await d1One('SELECT 1 FROM registrations WHERE event_id = ? AND account_id = ?', [
      event.id,
      req.account.accountId,
    ])
    if (existing) return res.json({ exists: true })

    let passengers = null
    if (event.extra) {
      passengers = validatePassengers(req.body?.passengers)
      if (passengers === null) return res.status(400).json({ error: 'Isi jumlah penumpang 0–6.' })
    }

    await d1('INSERT INTO registrations (event_id, account_id, passengers, car) VALUES (?, ?, ?, ?)', [
      event.id,
      req.account.accountId,
      passengers,
      event.extra ? req.account.car : null,
    ])
    res.status(201).json({ ok: true })
  } catch (error) {
    next(error)
  }
})
