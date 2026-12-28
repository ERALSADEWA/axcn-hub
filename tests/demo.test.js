import test from 'node:test'
import assert from 'node:assert/strict'
import {seed,handle,areas} from '../demo.js'
import {build} from 'vite'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'

const db=seed()
const get=(role,path)=>handle(db,role,'GET',path)
const post=(role,path,data)=>handle(db,role,'POST',path,data)
test('Delapan anggota dummy di tiga wilayah dan hanya tiga kolom publik',()=>{
 const members=get('guest','members')
 assert.equal(members.length,8)
 assert.deepEqual([...new Set(members.map(m=>m.area))],areas)
 for(const m of members)assert.deepEqual(Object.keys(m),['name','area','car'])
 assert.equal(get('guest','profile'),null)
})
test('Detail formulir hanya untuk Superadmin dan Korwil yang berwenang, termasuk dua Korwil Serci',()=>{
 const state=seed()
 const rows=role=>handle(state,role,'GET','members')
 for(const role of ['guest','member'])assert.ok(rows(role).every(m=>!('intake' in m)))
 assert.equal(rows('admin').filter(m=>m.intake).length,8)
 assert.deepEqual(rows('admin')[0].intake,{membershipNumber:'BNT-101',email:'ax001@example.com',consent:true})
 for(const [id,area] of [['AX-005','Kota Tangerang'],['AX-007','Serci'],['AX-008','Serci']]){
  const {key}=handle(state,'guest','POST','demo-login',{identifier:id})
  for(const m of rows(key))assert.equal('intake' in m,m.area===area)
 }
 handle(state,'admin','POST','members',{name:'Raka Pradana',area:'Kota Tangerang',car:'Avanza'})
 assert.equal(rows('admin').at(-1).intake,undefined)
 assert.equal(rows('admin')[2].intake.membershipNumber,null)
 assert.equal(rows('admin')[3].intake.email,null)
})
test('Cakupan Korwil dan nama sama',()=>{
 const entry={name:'Raka Pradana',area:'Serci',car:'Xenia'}
 for(const r of ['guest','member','korwil'])assert.throws(()=>post(r,'members',entry))
 post('admin','members',entry)
 post('korwil','members',{...entry,area:areas[0]})
 assert.equal(get('member','profile').car,'Avanza')
 assert.equal(db.members.length,10)
})
test('Izin penerbitan dan interaksi',()=>{
 const msg={title:'Tes',body:'Uji'}
 for(const r of ['guest','member'])assert.throws(()=>post(r,'posts',msg))
 for(const r of ['admin','korwil'])post(r,'posts',msg)
 for(const path of ['comments','likes','registrations'])assert.throws(()=>post('guest',path,{id:'a'}))
 post('member','comments',{id:'a',text:'Siap'})
 for(const like of [true,true,false]){post('member','likes',{id:'a',like});assert.equal(get('member','posts').find(p=>p.id==='a').count,Number(like))}
 assert.equal(db.posts.find(p=>p.id==='a').comments.length,1)
})
test('Registrasi unik, terpisah antar akun dan tanpa absensi otomatis',()=>{
 post('member','registrations',{id:'kopdar'})
 post('member','registrations',{id:'kopdar'})
 assert.equal(db.registrations.length,1)
 assert.equal(get('admin','events')[0].registered,false)
 assert.equal(get('member','events')[0].registered,true)
 assert.equal(get('member','events')[1].required,undefined)
 assert.equal(db.registrations[0].attendance,undefined)
 for(const passengers of ['',-1,7,1.5])assert.throws(()=>post('member','registrations',{id:'tour',passengers}))
 post('member','registrations',{id:'tour',passengers:'0'})
})
test('Render 38 kombinasi halaman, tema dan peran',async()=>{
 await build({logLevel:'error',build:{ssr:'src/main.jsx',outDir:'dist/ssr'}})
 const {App,PublicHome}=await import('../dist/ssr/main.js')
 const home=renderToStaticMarkup(React.createElement(PublicHome))
 for(const section of ["sejarah","galeri","agenda"])assert.ok(home.includes(`id="${section}"`))
 assert.match(home,/href="#portal"/)
 assert.match(home,/href="#acara\/kopdar"/)
 const shared=renderToStaticMarkup(React.createElement(PublicHome,{selectedEvent:'tour'}))
 assert.match(shared,/class="shared-event"[^]*?Touring pesisir Anyer[^]*?href="#acara\/tour"/)
 assert.match(shared,/Unduh kalender/)
 assert.doesNotMatch(home,/private-photo/)
 const local=renderToStaticMarkup(React.createElement(PublicHome,{album:{28:"private-photo"}}))
 assert.match(local,/src="private-photo"/)
 const featured=renderToStaticMarkup(React.createElement(PublicHome,{album:{31:'first.jpg',311:'second.jpg',32:'third.jpg',321:'fourth.jpg'}}))
 assert.ok(featured.indexOf('class="ax-celebration"')<featured.indexOf('id="sejarah"'))
 assert.match(featured,/class="ax-feature"[^>]*><img src="fourth.jpg"/)
 assert.equal((featured.match(/aria-label="Anniversary ke-/g)||[]).length,4)
 for(const initialRole of ['member','admin','korwil','guest']){
 const initialData=Object.fromEntries(['members','events','posts','profile'].map(k=>[k,handle(seed(),initialRole,"GET",k)]))
 for(const initialDark of [true,false])for(const initialPage of ['Beranda','Acara','Profil','Anggota',...(initialRole==='guest'?[]:['Media'])]){
 if(initialRole==="admin")initialData.accounts=handle(seed(),"admin","GET","accounts")
 // The fixture must remain bookable after the original demo dates.
 const renderData={...initialData,events:initialData.events.map(e=>({...e,date:'2099'+e.date.slice(4)}))}
 const html=renderToStaticMarkup(React.createElement(App,{initialRole,initialData:renderData,initialPage,initialDark}))
 assert.match(html,/class="brand"[^>]*><img class="axcn-original" src="[^"]*banten[^"]*"/)
 assert.doesNotMatch(html,/id="pass-login"|Simpan sandi baru/)
 assert.ok(html.includes('aria-current="page"'))
 assert.equal(html.includes('class="app dark"'),initialDark)
 if(initialPage==="Beranda"){
  assert.ok(html.includes("Jenis kabar"))
  assert.equal(html.includes('Ringkasan pengurus'),['admin','korwil'].includes(initialRole))
  assert.ok(html.includes({admin:"3 anggota tanpa akun",korwil:"2 anggota di wilayah saya",member:"0 acara saya",guest:"8 anggota"}[initialRole]))
 }
 if(initialPage==='Beranda')assert.equal(html.includes('Tulis kabar'),['admin','korwil'].includes(initialRole))
 assert.equal(html.includes('>Media</button>'),initialRole!=='guest')
 if(initialPage==='Media')assert.equal(html.includes('Buat album'),initialRole==='admin')
 if(initialPage==='Anggota')assert.equal(html.includes('Tambah anggota'),['admin','korwil'].includes(initialRole))
 if(initialPage==='Anggota'){
  assert.equal((html.match(/<details /g)||[]).length,{member:0,admin:8,korwil:2,guest:0}[initialRole])
  assert.equal(html.includes('ax001@example.com'),['admin','korwil'].includes(initialRole))
  assert.equal(html.includes('BNT-108'),initialRole==='admin')
 }
 if(initialPage==='Acara')assert.equal(html.includes('Jumlah penumpang'),initialRole!=='guest')
 }
 }
})

test('Nama, ID dan email demo mengenali akun yang sama dan menolak nama ganda',()=>{
 const state=seed()
 const login=identifier=>handle(state,'guest','POST','demo-login',{identifier}).key
 for(const identifier of [' Raka Pradana ','ax-001','AX001@EXAMPLE.COM'])assert.equal(login(identifier),'member')
 assert.equal(login('AX-002'),'admin')
 assert.equal(login('AX-005'),'korwil')
 assert.throws(()=>login('AX-003'))
 handle(state,'admin','POST','members',{name:'Raka Pradana',area:areas[1],car:'Xenia'})
 handle(state,'admin','POST','accounts',{id:'member-8'})
 assert.throws(()=>login('Raka Pradana'))
 assert.equal(login('AX-001'),'member')
 assert.notEqual(login('AX-009'),'member')
})

test('Hanya admin demo bisa membuat akun, tanpa memberikan hak admin kepada anggota',()=>{
 const state=seed()
 for(const role of ['guest','member','korwil']){
  assert.throws(()=>handle(state,role,'GET','accounts'))
  assert.throws(()=>handle(state,role,'POST','accounts',{id:'2'}))
 }
 const create=id=>handle(state,'admin','POST','accounts',{id,role:'admin'})
 assert.throws(()=>create('absent'))
 create('2')
 assert.throws(()=>create('2'))
 const {key}=handle(state,'guest','POST','demo-login',{identifier:'AX-003'})
 assert.throws(()=>handle(state,key,'POST','accounts',{id:'3'}))
 assert.equal(handle(state,key,'GET','profile').name,'Bayu Putra')
 handle(state,key,'POST','registrations',{id:'kopdar'})
 assert.equal(handle(state,'member','GET','events')[0].registered,false)
 assert.equal(handle(state,key,'GET','events')[0].registered,true)
})

test('Dua Korwil Serci mengelola satu wilayah dengan riwayat masing-masing',()=>{
 const state=seed()
 state.accounts=[{key:'korwil',id:'4'},{key:'user-6',id:'6'}]
 state.members[6].area='Serci 1'
 state.members[7].area='Serci 2'
 const keys=['AX-007','AX-008'].map(identifier=>handle(state,'guest','POST','demo-login',{identifier}).key)
 assert.notEqual(keys[0],keys[1])
 assert.deepEqual(areas,['Kota Tangerang','Tangkab','Serci'])
 for(const key of keys){
  const profile=handle(state,key,'GET','profile')
  assert.equal(profile.area,'Serci')
  assert.equal(profile.korwil,true)
  const add=area=>handle(state,key,'POST','members',{name:'Contoh',area,car:'Xenia'})
  add('Serci')
  for(const other of ['Kota Tangerang','Tangkab','Serci 1','Serci 2'])assert.throws(()=>add(other))
  assert.throws(()=>handle(state,key,'POST','accounts',{id:'2'}))
 }
 assert.equal(handle(state,keys[1],'GET','members').filter(m=>m.area==='Serci').length,6)
 handle(state,keys[0],'POST','registrations',{id:'kopdar'})
 assert.equal(handle(state,keys[1],'GET','events')[0].registered,false)
})
