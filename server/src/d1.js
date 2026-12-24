// Klien Cloudflare D1 lewat REST API, dipanggil langsung dari Express
// (bukan lewat binding Workers) sesuai https://developers.cloudflare.com/api
// operasi "D1 Database Query".
function endpoint() {
  return `https://api.cloudflare.com/client/v4/accounts/${process.env.CF_ACCOUNT_ID}/d1/database/${process.env.CF_D1_DATABASE_ID}/query`
}

export async function d1(sql, params = []) {
  const res = await fetch(endpoint(), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.CF_API_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ sql, params }),
  })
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
