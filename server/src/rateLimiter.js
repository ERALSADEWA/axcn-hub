import { rateLimit } from 'express-rate-limit'

// Penyimpanan di memori proses (default express-rate-limit) berarti di
// Vercel (serverless) batasnya per instance yang sedang hangat, bukan
// global lintas semua instance. Kalau dua env var Upstash ini diisi
// (Upstash Redis, REST API, tingkat gratis tidak perlu kartu kredit),
// pembatas beralih otomatis ke penghitung bersama lewat Redis — tanpa
// perlu ubah kode pemanggilnya.
const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN
const distributed = Boolean(UPSTASH_URL && UPSTASH_TOKEN)

export const rateLimiterBackend = distributed ? 'upstash' : 'memory'

async function upstashPipeline(commands) {
  const res = await fetch(`${UPSTASH_URL}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${UPSTASH_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands),
  })
  return res.json()
}

export function createRateLimiter({ windowMs, limit, keyPrefix, message, keyGenerator }) {
  if (!distributed) {
    return rateLimit({ windowMs, limit, ...(keyGenerator?{keyGenerator}:{}), standardHeaders: true, legacyHeaders: false, message })
  }

  const windowSeconds = Math.ceil(windowMs / 1000)
  return async (req, res, next) => {
    try {
      // Jendela tetap (fixed window): kunci berbeda tiap windowMs, jadi
      // otomatis kedaluwarsa tanpa perlu dibersihkan manual.
      const key = `rl:${keyPrefix}:${keyGenerator?keyGenerator(req):req.ip}:${Math.floor(Date.now() / windowMs)}`
      const results = await upstashPipeline([
        ['INCR', key],
        ['EXPIRE', key, windowSeconds],
      ])
      const count = results?.[0]?.result
      if (typeof count === 'number' && count > limit) {
        return res.status(429).json(message)
      }
      next()
    } catch (error) {
      // Upstash sedang bermasalah tidak boleh membuat seluruh API ikut
      // down — lanjutkan permintaan ini tanpa pembatas, dan catat di log.
      console.error('Pembatas laju (Upstash) gagal, melanjutkan tanpa batas:', error)
      next()
    }
  }
}
