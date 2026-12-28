// Sumber login boleh mencakup staf. Kueri direktori tetap membaca members.
export function profileSource(enabled = process.env.AXCN_STAFF_PROFILES === '1') {
  return enabled
    ? "(SELECT id, name, area, car, kind FROM account_profiles)"
    : "(SELECT id, name, area, car, 'member' AS kind FROM members)"
}

export function profileResponse(account) {
  const {role, area, car, name, login, email} = account
  return {korwil:role==='korwil', role, area, car, name, login, email, staffOnly:account.staffOnly===true}
}

export function sessionQuery(managed = false, enabled) {
  return `SELECT a.id as account_id, a.token_version, a.role, a.login, a.email,
    m.id as member_id, m.name, m.area, m.car, m.kind
    FROM accounts a JOIN ${profileSource(enabled)} m ON m.id=a.member_id
    WHERE a.id=? AND (m.kind='member' OR (m.kind='staff' AND a.role='admin'))
    ${managed ? 'AND a.disabled=0 AND a.temporary_until IS NULL' : ''}`
}
