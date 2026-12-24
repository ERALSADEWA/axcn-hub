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

import {api,account,uploadPhoto} from '../src/online.js'
test('Portal online memakai cookie, sesi server, dan tidak mengirim peran demo',async t=>{
 const calls=[]
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  calls.push([url,options])
  return Response.json(url==='/api/profile'?{role:'korwil',area:'Serci'}:{ok:true})
 })
 await api('login',{identifier:'uji',password:'test'})
 assert.equal((await account()).area,'Serci')
 for(const name of ['members','posts','events'])await api(name)
 for(const name of ['registrations','comments','likes','members','posts','logout'])await api(name,{})
 for(const [url,options] of calls){
  assert.equal(options.credentials,'same-origin')
  assert.equal(options.cache,'no-store')
  assert.equal(options.mode,'same-origin')
  assert.equal(options.redirect,'error')
  assert.equal(options.headers['X-AXCN-Request'],options.method==='POST'?'portal':undefined)
  assert.ok(!('x-demo-role' in options.headers))
  assert.ok(url.startsWith('/api/'))
 }
 for(const path of ['promote','accounts','unlinked-members','demo-login'])await assert.rejects(api(path,{}))
})
test('Foto uji dikirim sebagai multipart, format lain ditolak',async t=>{
 const mock=t.mock.method(globalThis,'fetch',async()=>Response.json({url:'https://res.cloudinary.com/example/photo.jpg'}))
 await assert.rejects(uploadPhoto(new File(['x'],'test.txt',{type:'text/plain'})))
 await uploadPhoto(new File(['x'],'image.jpg',{type:'image/jpeg'}))
 assert.equal(mock.mock.callCount(),1)
 const [url,options]=mock.mock.calls[0].arguments
 assert.equal(url,'/api/upload')
 assert.equal(options.headers['X-AXCN-Request'],'portal')
 assert.equal(options.headers['Content-Type'],undefined)
 assert.equal(options.body.get('image').name,'image.jpg')
})
test('Sesi kedaluwarsa tidak dialihkan ke data demo',async t=>{
 t.mock.method(globalThis,'fetch',async()=>Response.json({error:'Masuk kembali'},{status:401}))
 await assert.rejects(account(),{status:401})
})

test('Daftar khusus admin membedakan nama yang sama dan menolak ID tidak valid',async t=>{
 const {unlinkedMembers}=await import('../src/online.js')
 const row={name:'Contoh',area:'Serci',car:'Avanza'}
 let rows=[{...row,id:'a'},{...row,id:'b'}]
 const mock=t.mock.method(globalThis,'fetch',async()=>Response.json(rows))
 assert.equal((await unlinkedMembers())[1].id,'b')
 assert.equal(mock.mock.calls[0].arguments[0],'/api/unlinked-members')
 for(rows of [[row],[{...row,id:'a'},{...row,id:'a'}]])await assert.rejects(unlinkedMembers())
 await assert.rejects(api('register'))
 await api('register',{memberId:'b',login:'contoh',email:'uji@example.com',password:'uji-fiktif'})
 const [url,options]=mock.mock.calls.at(-1).arguments
 assert.equal(url,'/api/register')
 assert.equal(JSON.parse(options.body).memberId,'b')
 assert.equal(options.method,'POST')
})

test('Form admin menormalkan ID dan email serta menghitung batas sandi dalam byte',async()=>{
 const {registrationFields}=await import('../src/online.js')
 const fields=new FormData()
 fields.set('login',' AX-008 ')
 fields.set('email',' Uji@Example.COM ')
 const password='🌊'.repeat(18)
 fields.set('password',password)
 fields.set('confirm',password)
 assert.deepEqual(registrationFields(fields),{login:'ax-008',email:'uji@example.com',password})
 fields.set('password',password+'a')
 assert.throws(()=>registrationFields(fields),/cocok/)
 fields.set('confirm',password+'a')
 assert.throws(()=>registrationFields(fields),/72 byte/)
 fields.set('email','contoh')
 assert.throws(()=>registrationFields(fields),/email/)
})
