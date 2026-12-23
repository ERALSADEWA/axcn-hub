import { test } from 'node:test'
import assert from 'node:assert/strict'
import { request } from '../src/api.js'

test('Klien HTTP meminta direktori lalu mengirim pendaftaran sebagai JSON', async t => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => Response.json({ok:true}))
  await request('member','members')
  await request('member','registrations',{id:'kopdar'})
  const [read, write] = fetchMock.mock.calls.map(call => call.arguments)
  assert.equal(read[0], '/api/members')
  assert.equal(read[1].method, 'GET')
  assert.equal(read[1].body, undefined)
  assert.equal(write[0], '/api/registrations')
  assert.equal(write[1].method, 'POST')
  assert.equal(write[1].headers['Content-Type'], 'application/json')
  assert.deepEqual(JSON.parse(write[1].body), {id:'kopdar'})
})

test('Pesan penolakan dari API diteruskan ke tampilan', async t => {
  t.mock.method(globalThis,'fetch',async()=>Response.json({error:'Akses ditolak'},{status:403}))
  await assert.rejects(request('guest','registrations',{id:'kopdar'}),/Akses ditolak/)
})
