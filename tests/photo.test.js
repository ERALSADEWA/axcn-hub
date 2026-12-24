import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fitPhoto,preparePhoto} from '../src/photo.js'
test('Foto horizontal dan vertikal mempertahankan rasio tanpa memperbesar foto kecil',()=>{
 assert.deepEqual(fitPhoto(4000,3000,1920),[1920,1440])
 assert.deepEqual(fitPhoto(3000,4000,1600),[1200,1600])
 assert.deepEqual(fitPhoto(320,200,1024),[320,200])
 assert.throws(()=>fitPhoto(9000,9000,1024))
})
test('Berkas kosong, terlalu besar, dan video ditolak sebelum kompresi',async()=>{
 for(const file of [{type:'image/jpeg',size:0},{type:'image/png',size:17*1024*1024},{type:'video/mp4',size:1234}])
  await assert.rejects(preparePhoto(file),/16 MB/)
})
test('Kompresi mencoba WebP dan dapat beralih ke JPEG tanpa menggunakan nama file asli',async t=>{
 for(const webp of [true,false]){
  let attempts=0
  const ctx={drawImage(){},fillRect(){}}
  const browser={Image:class{naturalWidth=4000;naturalHeight=3000;async decode(){}}}
  browser.document={createElement:()=>({getContext:()=>ctx,toBlob(cb,type){
   if(type==='image/webp'&&!webp)return cb(null)
   cb(new Blob([new Uint8Array(++attempts===1?600000:300000)],{type}))
  }})}
  const photo=await preparePhoto(new File(['x'],'private.jpg',{type:'image/jpeg'}),browser)
  assert.equal(photo.size,300000)
  assert.equal(photo.name,webp?'axcn.webp':'axcn.jpg')
 }
})
