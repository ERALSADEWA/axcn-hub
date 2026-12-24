// Cookie sesi dipasang sameSite:'none' (wajib untuk lintas domain), yang
// berarti proteksi CSRF bawaan browser dari SameSite tidak berlaku di sini.
// Header kustom ini jadi penggantinya: form HTML lintas situs biasa (yang
// jadi vektor CSRF klasik) tidak bisa menambahkan header custom, jadi
// mewajibkan header ini di semua permintaan pengubah data cukup untuk
// menolak permintaan yang dipaksakan dari situs lain lewat cookie korban.
const HEADER_NAME = 'x-axcn-request'
const HEADER_VALUE = 'portal'
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

export function csrfGuard(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next()
  if (req.headers[HEADER_NAME] !== HEADER_VALUE)
    return res.status(403).json({ error: 'Permintaan ditolak.' })
  next()
}
