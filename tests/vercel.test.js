import {test} from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'vite'
import {readFileSync,existsSync} from 'node:fs'
import {albumURLs,publicIds} from '../src/album.js'

test('Hanya build demo Vercel yang mengaktifkan data browser',async()=>{
 const config=JSON.parse(readFileSync('vercel.json','utf8'))
 assert.equal(config.buildCommand,'npm run build -- --mode online')
 for(const mode of ['demo','production','online']){
  const result=await build({mode,logLevel:'error',build:{write:false}})
  const files=result.output
  const html=files.find(file=>file.fileName==='index.html').source
  assert.equal(html.includes('window.AXCN_OFFLINE=true'),mode==='demo')
  assert.equal(html.includes('rel="manifest"'),mode==='online')
  const photos=files.map(f=>f.fileName).filter(f=>f.startsWith('album/')).sort()
  if(mode!=='online')assert.deepEqual(photos,[])
  if(mode==='online'){
   if(existsSync('.demo/album')||existsSync('src/anniversary')){
    assert.deepEqual(photos,publicIds.map(id=>'album/'+id+'.jpg').sort())
   }
   assert.doesNotMatch(html,/<script(?![^>]* src=)|<style| style=|location\.replace|AXCN-Offline/)
   const js=files.filter(f=>f.type==='chunk').map(f=>f.code).join('')
   assert.ok(!js.includes('x-demo-role'))
   assert.ok(!js.includes('demo-login'))
   assert.doesNotMatch(js,/BNT-101|bayu@example.com|Simpan koreksi|Verifikasi formulir/)
   assert.ok(js.includes('same-origin'))
   assert.ok(js.includes('/sw.js'))
  }
  assert.ok(!files.some(file=>/AXCN-Lokal|\.demo\/|\.sqlite/.test(file.fileName)))
 }
})

test('Tab akun online hanya muncul untuk admin dan kedua rute tersedia melalui Vercel',async()=>{
 const {createElement}=await import('react')
 const {renderToStaticMarkup}=await import('react-dom/server')
 const {App,PublicHome}=await importAfterBuild()
 const home=renderToStaticMarkup(createElement(PublicHome))
 assert.match(home,/class="ax-feature"[^>]*><img src="\/album\/321.jpg"/)
 assert.match(home,/class="ax-enlarge"[^>]*><img src="\/album\/28.jpg"/)
 assert.equal(new Set(publicIds).size,13)
 for(const url of Object.values(albumURLs()))assert.ok(home.includes('src="'+url+'"'))
 assert.match(home,/16 foto/)
 assert.doesNotMatch(home,/Ilustrasi logo|private-photo/)
 for(const role of ['guest','member','korwil','admin']){
  const html=renderToStaticMarkup(createElement(App,{initialPage:'Anggota',initialRole:role,initialData:{members:[{name:'Nama Rahasia',car:'Avanza',area:'Serci'}],profile:role==='guest'?null:{role,area:'Serci'}}}))
  const profile=renderToStaticMarkup(createElement(App,{initialPage:'Profil',initialRole:role,initialData:{events:[],profile:role==='guest'?null:{name:'Raka',role,area:'Serci'}}}))
  assert.equal(profile.includes('Pratinjau YouTube'),role!=='guest')
  assert.ok(!profile.includes('<iframe'))
  assert.equal(profile.includes('Arsip komunitas'),['admin','korwil'].includes(role))
  assert.ok(!profile.includes('Unggah foto uji'))
  assert.equal(profile.includes('Simpan sandi baru'),role!=='guest')
  assert.equal(html.includes('Nama Rahasia'),role!=='guest')
  assert.equal(html.includes('Kelola akun'),role==='admin')
  assert.equal(html.includes('Data tambahan dari Google Form belum tersedia'),['admin','korwil'].includes(role))
  assert.doesNotMatch(html,/BNT-101|Disetujui/)
  const record={name:'Contoh',car:'Avanza',area:'Serci',intake:{membershipNumber:'TEST-90',email:'test90@example.com',consent:true}}
  const directory=(area,member)=>renderToStaticMarkup(createElement(App,{initialPage:'Anggota',initialRole:role,initialData:{members:[member],profile:{role,area}}}))
  assert.equal(directory('Serci',record).includes('TEST-90'),['admin','korwil'].includes(role))
  assert.equal(directory('Tangkab',record).includes('test90@example.com'),role==='admin')
  assert.doesNotMatch(directory('Serci',{...record,intake:{...record.intake,consent:false}}),/TEST-90|test90@example.com/)
 }
 const route=JSON.parse(readFileSync('vercel.json','utf8')).rewrites[0].source
 for(const name of ['register','unlinked-members','change-password','google-media','google-return','google-chunk'])assert.ok(route.includes(name))
 async function importAfterBuild(){
  await build({mode:'online',logLevel:'error',build:{ssr:'src/main.jsx',outDir:'dist/ssr-online'}})
  return import('../dist/ssr-online/main.js')
 }
})

test('Halaman Vercel membatasi sumber daya dan framing, API mempertahankan no-store',()=>{
 const {headers,rewrites}=JSON.parse(readFileSync('vercel.json','utf8'))
 const byPath=path=>Object.fromEntries(headers.find(rule=>rule.source===path).headers.map(h=>[h.key,h.value]))
 const all=byPath('/(.*)')
 const policy=all['Content-Security-Policy'].split(';').map(d=>d.trim())
 for(const rule of ["default-src 'self'","script-src 'self'","style-src 'self'","connect-src 'self'","frame-ancestors 'none'","object-src 'none'","base-uri 'none'","form-action 'self'","img-src 'self' data: blob: https://res.cloudinary.com https://tile.openstreetmap.org"])assert.ok(policy.includes(rule),rule)
 assert.ok(policy.includes('frame-src https://www.youtube-nocookie.com'))
 assert.equal(all['X-Frame-Options'],'DENY')
 assert.equal(all['X-Content-Type-Options'],'nosniff')
 assert.equal(all['Referrer-Policy'],'strict-origin-when-cross-origin')
 assert.match(byPath('/api/(.*)')['Cache-Control'],/no-store/)
 assert.equal(rewrites.length,1)
 assert.doesNotMatch(rewrites[0].source,/promote|demo-login/)
})

test('Pengunjung online tidak meminta direktori maupun profil saat membuka dashboard',async t=>{
 const {pathToFileURL}=await import('node:url')
 const result=await build({mode:'online',logLevel:'error',build:{ssr:'src/api.js',outDir:'dist/ssr-api'}})
 const entry=result.output.find(f=>f.isEntry)
 const {request}=await import(pathToFileURL('dist/ssr-api/'+entry.fileName))
 const mock=t.mock.method(globalThis,'fetch',async()=>Response.json([]))
 assert.deepEqual(await request('guest','members'),[])
 assert.equal(await request('guest','profile'),null)
 assert.equal(mock.mock.callCount(),0)
 await request('member','members')
 assert.equal(mock.mock.calls[0].arguments[0],'/api/members')
})
