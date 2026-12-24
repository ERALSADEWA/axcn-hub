import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import { randomUUID } from 'node:crypto'

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_BYTES = 5 * 1024 * 1024

function client() {
  return new S3Client({
    region: 'auto',
    endpoint: process.env.R2_ENDPOINT,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    },
  })
}

// R2 kompatibel API S3 (https://developers.cloudflare.com/r2/api/s3/api/),
// jadi dipanggil dengan @aws-sdk/client-s3 biasa, tanpa perlu Workers.
export async function uploadImage(file) {
  if (!file) throw Object.assign(new Error('Pilih berkas gambar.'), { status: 400 })
  if (!ALLOWED_TYPES.has(file.mimetype))
    throw Object.assign(new Error('Format gambar harus JPEG, PNG, atau WebP.'), { status: 400 })
  if (file.size > MAX_BYTES)
    throw Object.assign(new Error('Ukuran gambar maksimal 5 MB.'), { status: 400 })

  const extension = file.mimetype.split('/')[1]
  const key = `uploads/${randomUUID()}.${extension}`
  await client().send(
    new PutObjectCommand({
      Bucket: process.env.R2_BUCKET,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
    }),
  )
  return `${process.env.R2_PUBLIC_URL}/${key}`
}
