import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
test('Finder mengarah ke file mandiri dan Vite tidak dialihkan',()=>{
 const entry=fs.readFileSync('index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1]
 for(const href of ['file:///Folder%20Tes/index.html','http://localhost:5173/']){
  let result
  vm.runInNewContext(entry,{URL,location:{protocol:new URL(href).protocol,href,replace:u=>result=u}})
  assert.equal(result,href.startsWith('file:')?'file:///Folder%20Tes/AXCN-Offline.html':undefined)
 }
 const html=fs.readFileSync('AXCN-Offline.html','utf8')
 assert.doesNotMatch(html,/<script[^>]+src=|<link rel="stylesheet"|location\.replace\(/)
 assert.match(html,/data:image\/svg\+xml;base64/)
 assert.match(html,/window.AXCN_OFFLINE=true/)
})
test('Pendaftaran tanpa izin penyimpanan tidak membutuhkan jaringan',async()=>{
 globalThis.AXCN_OFFLINE=true
 Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('dibatasi')}})
 const {request}=await import('../src/api.js')
 await request('member','registrations',{id:'kopdar'})
 assert.equal((await request('member','events'))[0].registered,true)
 assert.equal((await request('guest','events'))[0].registered,false)
})
