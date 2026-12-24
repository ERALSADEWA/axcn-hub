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

// file.mimetype dikirim klien dan bisa dipalsukan (mis. berkas .exe
// dinamai ulang jadi "foto.jpg" dengan mimetype disetel manual ke
// image/jpeg). Memeriksa byte pembuka berkas (magic bytes) memastikan
// isinya benar-benar format gambar yang diklaim, bukan cuma labelnya.
function sniffImageType(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg'
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  )
    return 'image/png'
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  )
    return 'image/webp'
  return null
}

// Cloudinary (bukan Cloudflare R2): tingkat gratisnya tidak minta kartu
// kredit, cukup untuk tugas kuliah. https://cloudinary.com/documentation
export function uploadImage(file) {
  if (!file) throw Object.assign(new Error('Pilih berkas gambar.'), { status: 400 })
  if (!ALLOWED_TYPES.has(file.mimetype))
    throw Object.assign(new Error('Format gambar harus JPEG, PNG, atau WebP.'), { status: 400 })
  if (file.size > MAX_BYTES)
    throw Object.assign(new Error('Ukuran gambar maksimal 4 MB.'), { status: 400 })
  if (sniffImageType(file.buffer) !== file.mimetype)
    throw Object.assign(new Error('Isi berkas tidak cocok dengan format gambar yang diklaim.'), { status: 400 })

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
