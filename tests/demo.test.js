import test from 'node:test'
import assert from 'node:assert/strict'
import {seed,handle,areas} from '../demo.js'
import {build} from 'vite'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'

const db=seed()
const get=(role,path)=>handle(db,role,'GET',path)
const post=(role,path,data)=>handle(db,role,'POST',path,data)
test('Delapan anggota dummy di empat wilayah dan hanya tiga kolom publik',()=>{
 const members=get('guest','members')
 assert.equal(members.length,8)
 assert.deepEqual([...new Set(members.map(m=>m.area))],areas)
 for(const m of members)assert.deepEqual(Object.keys(m),['name','area','car'])
 assert.equal(get('guest','profile'),null)
})
test('Cakupan Korwil dan nama sama',()=>{
 const entry={name:'Raka Pradana',area:'Serci 2',car:'Xenia'}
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
test('Render 32 kombinasi halaman, tema dan peran',async()=>{
 await build({logLevel:'error',build:{ssr:'src/main.jsx',outDir:'dist/ssr'}})
 const {App,PublicHome}=await import('../dist/ssr/main.js')
 const home=renderToStaticMarkup(React.createElement(PublicHome))
 for(const section of ["sejarah","galeri","agenda"])assert.ok(home.includes(`id="${section}"`))
 assert.match(home,/href="#portal"/)
 assert.match(home,/href="#acara"/)
 assert.doesNotMatch(home,/private-photo/)
 const local=renderToStaticMarkup(React.createElement(PublicHome,{album:{28:"private-photo"}}))
 assert.match(local,/src="private-photo"/)
 for(const initialRole of ['member','admin','korwil','guest']){
 const initialData=Object.fromEntries(['members','events','posts','profile'].map(k=>[k,handle(seed(),initialRole,"GET",k)]))
 for(const initialDark of [true,false])for(const initialPage of ['Beranda','Acara','Profil','Anggota']){
 const html=renderToStaticMarkup(React.createElement(App,{initialRole,initialData,initialPage,initialDark}))
 assert.ok(html.includes('aria-current="page"'))
 assert.equal(html.includes('class="app dark"'),initialDark)
 if(initialPage==='Beranda')assert.equal(html.includes('Tulis kabar'),['admin','korwil'].includes(initialRole))
 if(initialPage==='Anggota')assert.equal(html.includes('Tambah anggota'),['admin','korwil'].includes(initialRole))
 if(initialPage==='Acara')assert.equal(html.includes('Jumlah penumpang'),initialRole!=='guest')
 }
 }
})
