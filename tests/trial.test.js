import {test} from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'vite'
import {pathToFileURL} from 'node:url'
import {trialOpen,trialEnd,trialRoles,trialRole} from '../src/trial.js'

test('Lima pilihan uji, tautan asing ditolak, masa uji berakhir pukul 00.00 WIB',()=>{
 assert.deepEqual(trialRoles.map(([id])=>trialRole('#'+id)),['member','korwil','admin','user-6','user-7'])
 for(const hash of ['#portal','#admin/','#user-0','#constructor',''])assert.equal(trialRole(hash),null)
 assert.equal(trialOpen(trialEnd-1),true)
 assert.equal(trialOpen(Date.parse('2027-01-11T00:00:00+07:00')),false)
})

test('Build uji terpisah dari cookie, penyimpanan browser, service worker dan klien API',async()=>{
 const result=await build({mode:'trial',logLevel:'error',base:'/uji/',publicDir:false,build:{write:false}})
 const assets=result.output
 const html=assets.find(f=>f.fileName==='index.html').source
 assert.match(html,/src="\/uji\/assets\//)
 assert.doesNotMatch(html,/manifest|location.replace|<script(?![^>]* src=)/)
 const js=assets.filter(f=>f.type==='chunk').map(f=>f.code).join('')
 assert.match(js,/Mode uji/)
 assert.doesNotMatch(js,/\/api\/|X-AXCN-Request|x-demo-role|localStorage|\/sw\.js|axcn_token|Sandi Superadmin/)
})

test('Uji semua peran dan perubahan sementara tanpa jaringan',async t=>{
 const outDir='dist/ssr-trial-api'
 const result=await build({mode:'trial',logLevel:'error',build:{ssr:'src/api.js',outDir}})
 const url=pathToFileURL(outDir+'/'+result.output.find(f=>f.isEntry).fileName)
 const {request}=await import(url)
 const never=t.mock.method(globalThis,'fetch',()=>{throw Error('Tidak boleh menghubungi server')})
 const logins=[]
 for(const [id] of trialRoles){
  const profile=await request(id,'profile')
  logins.push(profile.login)
  const list=await request(id,'members')
  const details=list.filter(m=>m.intake)
  if(id==='member')assert.equal(details.length,0)
  else if(id==='admin')assert.equal(details.length,8)
  else assert.ok(details.length>0&&details.every(m=>m.area===profile.area))
 }
 assert.deepEqual(logins,['AX-001','AX-005','AX-002','AX-007','AX-008'])
 await request('admin','posts',{title:'Sementara',body:'Contoh'})
 assert.equal((await request('member','posts'))[0].title,'Sementara')
 const fresh=await import(url.href+'?fresh')
 assert.notEqual((await fresh.request('member','posts'))[0].title,'Sementara')
 assert.equal(never.mock.callCount(),0)
})

test('Dasbor dan direktori membatasi tombol kelola akun ke Superadmin dalam mode uji',async()=>{
 const {createElement}=await import('react')
 const {renderToStaticMarkup}=await import('react-dom/server')
 const outDir='dist/ssr-trial-views'
 const result=await build({mode:'trial',logLevel:'error',build:{ssr:'src/main.jsx',outDir}})
 const {App}=await import(pathToFileURL(outDir+'/'+result.output.find(f=>f.isEntry).fileName))
 const {handle,seed}=await import('../demo.js')
 for(const [initialRole] of trialRoles){
  const db=seed()
  const read=key=>handle(db,initialRole,'GET',key)
  const initialData={members:read('members'),events:read('events'),profile:read('profile'),posts:read('posts'),accounts:initialRole==='admin'?read('accounts'):null}
  const page=initialPage=>renderToStaticMarkup(createElement(App,{initialRole,initialPage,initialData,initialDark:false}))
  assert.ok(page('Beranda').includes('Halo, '+initialData.profile.name))
  assert.equal(page('Anggota').includes('Kelola akun'),initialRole==='admin')
  assert.doesNotMatch(page('Profil'),/Ganti sandi|Simpan sandi baru/)
 }
})
