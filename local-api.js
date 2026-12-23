import { DatabaseSync } from 'node:sqlite'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { areas, handle, seed, normalizeArea } from './demo.js'

export function openDemo(directory) {
  mkdirSync(directory, { recursive: true })
  const db = new DatabaseSync(join(directory, 'axcn.sqlite'))
  db.exec(`
    CREATE TABLE IF NOT EXISTS areas (name TEXT PRIMARY KEY) STRICT;
    CREATE TABLE IF NOT EXISTS members (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 80),
      area TEXT NOT NULL REFERENCES areas(name),
      car TEXT NOT NULL CHECK(car IN ('Avanza','Xenia'))
    ) STRICT;
    CREATE TABLE IF NOT EXISTS demo_state (
      id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL CHECK(json_valid(data))
    ) STRICT;
  `)
  const add = db.prepare('INSERT INTO members VALUES (?, ?, ?, ?)')
  const list = db.prepare('SELECT id, name, area, car FROM members ORDER BY rowid')
  const state = db.prepare('SELECT data FROM demo_state WHERE id=1')
  function append({id,name,area,car}) { add.run(id,name,normalizeArea(area),car) }
  function transaction(work) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const result = work()
      db.exec('COMMIT')
      return result
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }
  try {
    transaction(() => {
      if (state.get()) {
        db.exec(`
          INSERT OR IGNORE INTO areas(name) VALUES ('Serci');
          UPDATE members SET area='Serci' WHERE area IN ('Serci 1','Serci 2');
          DELETE FROM areas WHERE name IN ('Serci 1','Serci 2');
        `)
        return
      }
      const legacy = join(directory, 'data.json')
      const {members, posts, events, registrations} = existsSync(legacy)
        ? JSON.parse(readFileSync(legacy, 'utf8')) : seed()
      if (![members,posts,events,registrations].every(Array.isArray)) throw Error('Data demo lama tidak valid.')
      for (const area of areas) db.prepare('INSERT INTO areas VALUES (?)').run(area)
      members.forEach(append)
      db.prepare('INSERT INTO demo_state VALUES (1, ?)').run(JSON.stringify({posts,events,registrations}))
    })
  } catch (error) {
    db.close()
    throw error
  }

  function run(role, method, path, input) {
    const data = {...JSON.parse(state.get().data), members:list.all()}
    const result = handle(data, role, method, path, input)
    if (method === 'POST') {
      const {members, ...rest} = data
      if (path === 'members') append(members.at(-1))
      else db.prepare('UPDATE demo_state SET data=? WHERE id=1').run(JSON.stringify(rest))
    }
    return result
  }

  async function middleware(req, res) {
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 'no-store')
    try {
      const path = req.url.slice(1).split('?')[0]
      const role = req.headers['x-demo-role'] || 'guest'
      if (req.method === 'GET') return res.end(JSON.stringify(run(role,'GET',path)))
      if (req.method !== 'POST') throw Error('Metode tidak tersedia.')
      if (req.headers['content-type']?.split(';')[0] !== 'application/json') throw Error('Gunakan JSON.')
      let body = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        if (Buffer.byteLength(body) > 8192) throw Error('Data terlalu panjang.')
      }
      const input = JSON.parse(body)
      if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('Gunakan objek JSON.')
      res.end(JSON.stringify(transaction(() => run(role,'POST',path,input))))
    } catch (error) {
      res.statusCode = error.message === 'Akses ditolak' ? 403 : error.code ? 500 : 400
      const message = error.code ? 'Database lokal bermasalah.' : error instanceof SyntaxError ? 'JSON tidak valid.' : error.message
      res.end(JSON.stringify({error:message}))
    }
  }
  return {middleware, close: () => db.close()}
}
