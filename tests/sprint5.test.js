import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {youtubeId} from '../src/video.js'
import {areaSummary} from '../src/portal.js'
import {areas,seed} from '../demo.js'
import {emptyMedia,updateMedia,galleryItems} from '../src/media.js'

test('Ikon PWA menggunakan dua ukuran PNG dan aplikasi memulai di portal',()=>{
 const manifest=JSON.parse(readFileSync('public/manifest.webmanifest'))
 assert.equal(manifest.start_url,'/#portal')
 assert.equal(manifest.display,'standalone')
 assert.deepEqual(manifest.icons.map(i=>i.sizes),['192x192','512x512'])
 for(const icon of manifest.icons){
  const png=readFileSync('public'+icon.src)
  assert.equal(png.toString('ascii',1,4),'PNG')
  assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),icon.sizes)
 }
})
test('Service worker hanya menyimpan bantuan offline dan melewatkan API, foto serta POST',async()=>{
 const listeners={}
 let saved
 const origin='https://example.org'
 const self={location:{origin},addEventListener:(k,f)=>listeners[k]=f}
 const caches={open:async()=>({addAll:async paths=>{saved=[...paths]}}),match:async path=>path}
 runInNewContext(readFileSync('public/sw.js','utf8'),{self,caches,URL,fetch:async()=>{throw Error('offline')}})
 let installed
 listeners.install({waitUntil(p){installed=p}})
 await installed
 assert.deepEqual(saved,['/offline.html','/offline.css','/axcn-192.png'])
 function lookup(path,mode='navigate',method='GET'){
  let response
  listeners.fetch({request:{url:new URL(path,origin).href,mode,method},respondWith(p){response=p}})
  return response
 }
 assert.equal(await lookup('/'),'/offline.html')
 assert.equal(await lookup('/offline.css','no-cors'),'/offline.css')
 for(const path of ['/api/profile','/api/posts','/api/members','/album/28.jpg','https://www.youtube-nocookie.com/'])assert.equal(lookup(path),undefined)
 assert.equal(lookup('/','navigate','POST'),undefined)
})
test('Pemutar hanya menerima ID dari tautan video YouTube yang didukung',()=>{
 const id='z0a-_123XYZ'
 for(const link of ['youtu.be/'+id+'?si=contoh','www.youtube.com/watch?v='+id+'&t=10','m.youtube.com/shorts/'+id,'youtube.com/live/'+id])assert.equal(youtubeId('https://'+link),id)
 for(const bad of ['https://example.org/watch?v='+id,'https://youtube.com.example.org/watch?v='+id,'https://youtu.be/123','file:///tmp/video','https://www.youtube.com/watch?v=%2F','https://youtu.be/'+id+'/x'])assert.equal(youtubeId(bad),null)
})
test('Ringkasan pengurus menjaga cakupan Korwil dan tidak menggandakan Serci',()=>{
 const {members}=seed()
 assert.equal(areaSummary(members,areas,'admin').reduce((n,g)=>n+g.total,0),8)
 assert.deepEqual(areaSummary(members,areas,'korwil','Serci'),[{area:'Serci',total:4,avanza:2,xenia:2}])
 for(const role of ['guest','member'])assert.deepEqual(areaSummary(members,areas,role),[])
})
test('Tinjau ulang menarik foto dari galeri dan beranda, hanya untuk admin',()=>{
 const admin={login:'admin',role:'admin'},member={login:'member',role:'member'}
 let data=updateMedia(emptyMedia(),member,{type:'submit',title:'Pertemuan',album:'Kopdar',src:'data:image/webp;base64,YQ=='})
 for(const type of ['approved','feature'])data=updateMedia(data,admin,{type,id:1})
 const action={type:'review',id:1}
 assert.throws(()=>updateMedia(data,member,action),/Superadmin/)
 data=updateMedia(data,admin,action)
 assert.equal(data.items[0].status,'pending')
 assert.equal(data.items[0].featured,false)
 assert.deepEqual(galleryItems(data),[])
})
