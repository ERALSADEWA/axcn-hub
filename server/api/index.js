import 'dotenv/config'
import { createApp } from '../src/app.js'

// Vercel memanggil fungsi ini sebagai handler (req,res) biasa; Express app
// sudah punya bentuk itu, jadi tidak perlu app.listen() di sini (beda
// dengan src/server.js yang dipakai untuk menjalankan lokal).
export default createApp()
