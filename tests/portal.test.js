import {test} from 'node:test'
import assert from 'node:assert/strict'
import {feedResults,upcoming,refreshPaths} from '../src/portal.js'
import {changePassword} from '../src/online.js'
import {seed} from '../demo.js'

test('Pencarian kabar menggabungkan kategori, isi dan penulis',()=>{
 const {posts}=seed()
 assert.equal(feedResults(posts,'Semua','  KORWIL ').length,1)
 assert.equal(feedResults(posts,'Tips','tumbler').length,0)
 assert.equal(feedResults(posts,'Pengumuman','tumbler').length,1)
})
test('Urutan agenda menurut hari WIB tanpa mengubah urutan data sumber',()=>{
 const events=seed().events.reverse()
 assert.deepEqual(upcoming(events,new Date('2026-12-27T17:00:00Z')).map(e=>e.id),['kopsan','tour'])
 assert.equal(events[0].id,'tour')
 assert.deepEqual(refreshPaths('comments'),['posts'])
 assert.deepEqual(refreshPaths('registrations'),['events'])
})
test('Ganti sandi online memeriksa ulang sandi baru dan mengirim hanya dua field',async t=>{
 const mock=t.mock.method(globalThis,'fetch',async()=>Response.json({ok:true}))
 const fields=new FormData()
 fields.set('currentPassword','uji-lama-123')
 fields.set('newPassword','uji-baru-123')
 await assert.rejects(changePassword(fields),/cocok/)
 fields.set('confirm','uji-baru-123')
 await changePassword(fields)
 assert.equal(mock.mock.callCount(),1)
 const [url,options]=mock.mock.calls[0].arguments
 assert.equal(url,'/api/change-password')
 assert.equal(options.headers['X-AXCN-Request'],'portal')
 assert.equal(options.method,'POST')
 assert.deepEqual(Object.keys(JSON.parse(options.body)),['currentPassword','newPassword'])
})
