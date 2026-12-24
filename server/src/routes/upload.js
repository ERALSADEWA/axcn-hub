import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import multer from 'multer'
import { d1 } from '../d1.js'
import { authenticate } from '../auth.js'
import { uploadImage } from '../cloudinary.js'

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024 } })

export const uploadRouter = Router()

uploadRouter.post('/upload', authenticate(true), upload.single('image'), async (req, res, next) => {
  try {
    const url = await uploadImage(req.file)
    const id = randomUUID()
    await d1('INSERT INTO images (id, owner_account_id, url) VALUES (?, ?, ?)', [id, req.account.accountId, url])
    res.status(201).json({ url })
  } catch (error) {
    next(error)
  }
})
