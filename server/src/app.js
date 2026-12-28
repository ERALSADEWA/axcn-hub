import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { createRateLimiter } from './rateLimiter.js'
import { csrfGuard } from './csrf.js'
import { authRouter } from './routes/auth.js'
import { eventsRouter } from './routes/events.js'
import { membersRouter } from './routes/members.js'
import { postsRouter } from './routes/posts.js'
import { googleMediaRouter } from './routes/googleMedia.js'
import { uploadRouter } from './routes/upload.js'

// CORS_ORIGIN boleh berisi beberapa alamat dipisah koma (frontend demo
// Vercel dan frontend GitHub Pages punya domain berbeda).
const allowedOrigins = (process.env.CORS_ORIGIN ?? '').split(',').map((o) => o.trim()).filter(Boolean)

// Pembatas umum buat semua rute /api, bukan cuma login: mencegah satu
// alamat IP membanjiri server dan menghabiskan kuota gratis D1/Cloudinary
// (lihat SECURITY.md soal pembahasan beban/DoS). Login punya batas lebih
// ketat sendiri di routes/auth.js. Otomatis terdistribusi (Upstash) kalau
// env var-nya ada — lihat src/rateLimiter.js.
const apiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  limit: 120,
  keyPrefix: 'api',
  message: { error: 'Terlalu banyak permintaan. Coba lagi sebentar lagi.' },
})

export function createApp() {
  // Gagal cepat saat boot kalau JWT_SECRET belum diset atau terlalu pendek,
  // daripada diam-diam menandatangani token dengan kunci lemah/undefined
  // dan baru ketahuan pas ada yang login.
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET belum diset atau kurang dari 32 karakter.')
  }

  const app = express()
  // Di belakang proxy Vercel; tanpa ini express-rate-limit salah membaca
  // alamat IP pengirim dan pembatasan login jadi tidak akurat.
  app.set('trust proxy', 1)
  app.disable('x-powered-by')
  // crossOriginResourcePolicy default Helmet ('same-origin') memblokir
  // fetch lintas domain walau CORS di bawah mengizinkannya — API ini
  // memang untuk dipakai lintas domain, jadi longgarkan itu saja.
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) callback(null, true)
        else callback(Object.assign(new Error('Origin tidak diizinkan.'), { status: 403 }))
      },
      credentials: true,
    }),
  )
  app.use(express.json({ limit: '32kb' }))
  app.use(cookieParser())
  app.use('/api', apiLimiter)
  // Data di sini selalu bergantung pada siapa yang login (status
  // suka/komentar/pendaftaran berbeda per akun) — jangan sampai di-cache
  // CDN atau browser dan tersaji ke akun lain.
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  app.use('/api', csrfGuard)

  app.use('/api', authRouter)
  app.use('/api', membersRouter)
  app.use('/api', postsRouter)
  app.use('/api', eventsRouter)
  app.use('/api', uploadRouter)
  app.use('/api', googleMediaRouter)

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
