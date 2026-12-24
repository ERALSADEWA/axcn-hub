import { v2 as cloudinary } from 'cloudinary'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
})

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
// Di bawah batas ukuran body request Vercel (~4.5 MB di paket gratis),
// supaya pesan galat kita yang tampil, bukan galat generik dari Vercel.
const MAX_BYTES = 4 * 1024 * 1024

// Cloudinary (bukan Cloudflare R2): tingkat gratisnya tidak minta kartu
// kredit, cukup untuk tugas kuliah. https://cloudinary.com/documentation
export function uploadImage(file) {
  if (!file) throw Object.assign(new Error('Pilih berkas gambar.'), { status: 400 })
  if (!ALLOWED_TYPES.has(file.mimetype))
    throw Object.assign(new Error('Format gambar harus JPEG, PNG, atau WebP.'), { status: 400 })
  if (file.size > MAX_BYTES)
    throw Object.assign(new Error('Ukuran gambar maksimal 4 MB.'), { status: 400 })

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'axcn-hub', resource_type: 'image' },
      (error, result) => {
        if (error) reject(Object.assign(new Error('Gagal mengunggah gambar.'), { status: 502 }))
        else resolve(result.secure_url)
      },
    )
    stream.end(file.buffer)
  })
}
