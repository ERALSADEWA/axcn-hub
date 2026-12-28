import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import multer from 'multer'
import { d1, d1One } from '../d1.js'
import { authenticate, requireRole } from '../auth.js'
import { uploadImage } from '../cloudinary.js'

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024 } })

// Per akun, bukan per IP (rate limiter umum di app.js sudah menangani per
// IP) — mencegah satu akun yang diretas/disalahgunakan menghabiskan kuota
// penyimpanan Cloudinary sendirian.
const MAX_UPLOADS_PER_DAY = 20

export const uploadRouter = Router()

uploadRouter.post('/upload', authenticate(true), requireRole('admin','korwil'), (req,res,next)=>{
  if(process.env.AXCN_LEGACY_CLOUDINARY!=='1')return res.status(410).json({error:'Buka Profil dan pilih Foto ke Drive.'})
  next()
}, upload.single('image'), async (req, res, next) => {
  try {
    const recent = await d1One(
      "SELECT COUNT(*) as count FROM images WHERE owner_account_id = ? AND created_at > datetime('now', '-1 day')",
      [req.account.accountId],
    )
    if (recent.count >= MAX_UPLOADS_PER_DAY)
      return res.status(429).json({ error: 'Batas unggah harian tercapai, coba lagi besok.' })

    const url = await uploadImage(req.file)
    const id = randomUUID()
    await d1('INSERT INTO images (id, owner_account_id, url) VALUES (?, ?, ?)', [id, req.account.accountId, url])
    res.status(201).json({ url })
  } catch (error) {
    next(error)
  }
})
