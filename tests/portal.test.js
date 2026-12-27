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

import {eventHash,readRoute,eventURL,eventCalendar,eventTime} from '../src/eventLinks.js'

test('Tautan acara mengarah ke agenda publik dan mempertahankan pilihan di portal',()=>{
 const id='tour/Serci #1'
 assert.deepEqual(readRoute(eventHash(id)),{portal:false,events:false,id})
 assert.deepEqual(readRoute(eventHash(id,true)),{portal:true,events:true,id})
 assert.equal(new URL(eventURL(id)).hash,eventHash(id))
 assert.equal(readRoute('#acara').events,true)
 assert.equal(readRoute('#portal').portal,true)
 assert.equal(readRoute('#agenda/%ZZ').id,'')
})
test('Kalender WIB tetap tepat saat melewati tengah malam UTC dan tidak memuat data anggota',()=>{
 const event={...seed().events[2],name:'Tour, Banten; '+ '🚗'.repeat(50),registered:true,passengers:3,place:'Anyer\r\nLokasi'}
 const text=eventCalendar(event,new Date('2026-12-27T12:00:00Z'))
 assert.match(text,/DTSTART:20270109T233000Z/)
 assert.match(text,/DTSTAMP:20261227T120000Z/)
 assert.match(text,/LOCATION:Anyer\\nLokasi/)
 assert.ok(text.includes('Tour\\, Banten\\;'))
 assert.doesNotMatch(text,/registered|passengers|�/)
 assert.ok(text.split('\r\n').every(line=>Buffer.byteLength(line)<=75))
 assert.ok(text.endsWith('END:VCALENDAR\r\n'))
 assert.equal(eventTime({...event,time:'25:30'}),null)
 assert.equal(eventTime({...event,date:'2027-02-30'}),null)
})
