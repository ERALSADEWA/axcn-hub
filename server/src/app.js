import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import { authRouter } from './routes/auth.js'
import { eventsRouter } from './routes/events.js'
import { membersRouter } from './routes/members.js'
import { postsRouter } from './routes/posts.js'
import { uploadRouter } from './routes/upload.js'

export function createApp() {
  const app = express()
  // Di belakang proxy Vercel; tanpa ini express-rate-limit salah membaca
  // alamat IP pengirim dan pembatasan login jadi tidak akurat.
  app.set('trust proxy', 1)
  app.use(cors({ origin: process.env.CORS_ORIGIN, credentials: true }))
  app.use(express.json({ limit: '32kb' }))
  app.use(cookieParser())

  app.use('/api', authRouter)
  app.use('/api', membersRouter)
  app.use('/api', postsRouter)
  app.use('/api', eventsRouter)
  app.use('/api', uploadRouter)

  app.use((req, res) => {
    res.status(404).json({ error: 'Rute tidak tersedia.' })
  })

  // Format galat harus {"error":"pesan"} sesuai README (kaitan dengan
  // penanganan galat di frontend, lihat M11).
  app.use((error, req, res, next) => {
    const status = error.status ?? (error.code === 'D1_ERROR' ? 502 : 500)
    const message = status >= 500 ? 'Terjadi kesalahan pada server.' : error.message
    if (status >= 500) console.error(error)
    res.status(status).json({ error: message })
  })

  return app
}
