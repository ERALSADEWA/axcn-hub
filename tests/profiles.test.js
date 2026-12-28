import test from 'node:test'
import assert from 'node:assert/strict'
import {directoryRows} from '../src/memberDirectory.js'
import {areaSummary} from '../src/portal.js'
import {handle,seed} from '../demo.js'
test('Ertiga masuk filter dan ringkasan wilayah tanpa mengubah dua jenis lain',()=>{
 const data=seed()
 const before=areaSummary(data.members,['Tangkab'],'admin')[0]
 handle(data,'admin','POST','members',{name:'Contoh',area:'Tangkab',car:'Ertiga'})
 assert.deepEqual(areaSummary(data.members,['Tangkab'],'admin')[0],{...before,total:before.total+1,ertiga:1})
 assert.equal(directoryRows(data.members,'admin',null,{car:'Ertiga'}).rows.length,1)
})

test('Staf terpisah dapat mengelola agenda tanpa QR atau pendaftaran anggota',async()=>{
 const {build}=await import('vite')
 const {createElement}=await import('react')
 const {renderToStaticMarkup}=await import('react-dom/server')
 await build({logLevel:'error',build:{ssr:'src/main.jsx',outDir:'dist/ssr-staff'}})
 const {App}=await import('../dist/ssr-staff/main.js')
 const data=Object.fromEntries(['members','accounts','events','posts','profile'].map(x=>[x,handle(seed(),'admin','GET',x)]))
 data.events=data.events.map(e=>({...e,date:'2099'+e.date.slice(4)}))
 data.profile={...data.profile,role:'admin',staffOnly:true,area:null,car:null,name:'Staf Uji',login:'staff'}
 for(const page of ['Profil','Acara','Beranda','Anggota']){
  const html=renderToStaticMarkup(createElement(App,{initialPage:page,initialRole:'admin',initialData:data}))
  if(page==='Profil'){
   assert.match(html,/Pengelola web/)
   assert.doesNotMatch(html,/QR anggota|<dt>Mobil/)
  }
  if(page==='Beranda'||page==='Acara')assert.doesNotMatch(html,/Saya ikut|Masuk daftar tunggu/)
  if(page==='Anggota')assert.match(html,/Ertiga/)
 }
})
