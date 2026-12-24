// Klien Cloudflare D1 lewat REST API, dipanggil langsung dari Express
// (bukan lewat binding Workers) sesuai https://developers.cloudflare.com/api
// operasi "D1 Database Query".
function endpoint() {
  return `https://api.cloudflare.com/client/v4/accounts/${process.env.CF_ACCOUNT_ID}/d1/database/${process.env.CF_D1_DATABASE_ID}/query`
}

// Vercel (paket gratis) sendiri memotong fungsi di ~10 detik; batas di
// bawah itu membuat kita yang mengembalikan pesan galat yang jelas
// ({"error":...}), bukan timeout generik dari platform.
const D1_TIMEOUT_MS = 8000

export async function d1(sql, params = []) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), D1_TIMEOUT_MS)
  let res
  try {
    res = await fetch(endpoint(), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.CF_API_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ sql, params }),
      signal: controller.signal,
    })
  } catch (error) {
    if (error.name === 'AbortError')
      throw Object.assign(new Error('Database tidak merespons, coba lagi.'), { code: 'D1_ERROR', status: 504 })
    throw Object.assign(new Error('Gagal menghubungi database.'), { code: 'D1_ERROR' })
  } finally {
    clearTimeout(timer)
  }
  const json = await res.json()
  if (!json.success) {
    const message = json.errors?.[0]?.message || 'Query database gagal.'
    throw Object.assign(new Error(message), { code: 'D1_ERROR' })
  }
  return json.result[0].results
}

export async function d1One(sql, params = []) {
  const rows = await d1(sql, params)
  return rows[0] ?? null
}
