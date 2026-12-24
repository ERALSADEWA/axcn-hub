import test from 'node:test'
import assert from 'node:assert/strict'
import {emptyMedia,updateMedia,galleryItems} from '../src/media.js'

const member={login:'AX-001',role:'member',name:'Anggota'}
const admin={login:'AX-002',role:'admin'}
const photo={type:'submit',title:'Kegiatan',album:'Kopdar',src:'data:image/webp;base64,YQ=='}
const pending=updateMedia(emptyMedia(),member,photo)
const approve={type:'approved',id:1}
const feature={type:'feature',id:1}

test('Galeri hanya menampilkan foto disetujui tanpa data pengirim',()=>{
 assert.deepEqual(galleryItems(pending),[])
 assert.deepEqual(galleryItems(updateMedia(pending,admin,{type:'rejected',id:1,note:'Buram'})),[])
 assert.deepEqual(galleryItems(updateMedia(pending,admin,approve)),[
  {id:1,title:photo.title,album:photo.album,src:photo.src,featured:false}
 ])
})
test('Album dan keputusan dibatasi ke Superadmin, penolakan perlu alasan',()=>{
 const album={type:'album',title:'Tahun baru'}
 for(const actor of [member,{...member,role:'korwil'}]){
  for(const action of [album,approve,feature])assert.throws(()=>updateMedia(pending,actor,action),/Superadmin/)
 }
 assert.throws(()=>updateMedia(pending,admin,{type:'rejected',id:1,note:' '}),/alasan/)
 assert.throws(()=>updateMedia(pending,member,photo),/sudah diajukan/)
 const added=updateMedia(pending,admin,album)
 assert.throws(()=>updateMedia(added,admin,{...album,title:'tahun BARU'}),/sudah digunakan/)
 assert.equal(updateMedia(added,member,{...photo,src:'data:image/jpeg;base64,Yg==',album:album.title}).items[0].album,album.title)
})
test('Beranda hanya memakai satu foto yang disetujui dan dapat melepasnya',()=>{
 assert.throws(()=>updateMedia(pending,admin,feature),/Setujui/)
 let state=updateMedia(pending,member,{...photo,src:'data:image/webp;base64,Yg=='})
 for(const action of [approve,feature,{...approve,id:2},{...feature,id:2}])state=updateMedia(state,admin,action)
 assert.deepEqual(galleryItems(state).filter(i=>i.featured).map(i=>i.id),[2])
 assert.ok(!galleryItems(updateMedia(state,admin,{...feature,id:2})).some(i=>i.featured))
})
