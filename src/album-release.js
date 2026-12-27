import {readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {publicIds} from './album.js'

// Hanya 13 foto yang disetujui 27 Desember 2026. Periksa kembali bila foto diganti.
const approved={
  28:'9d212136d994ab7b72662c0cb3fb115d1d1a035285d5cd7166ff4f8798d0472e',
  31:'1dc89764aacfe0979246fcf276c0802fd47e06849f8bef6f13896e93e38c3b91',
  311:'18bb85e7cb2877cab95f0ea9d1cb291fd39e143a10b3a404a8b49dc0215e7da2',
  32:'433d4ceb74ed293f7dfa3b652e072982773b34fa4752cc4f478963dc99bbf284',
  321:'596ae3143a9258d7f1dd045d95c822bb32f796e4f1ca5cfe3208c7e4b7762c6e',
  40:'a285f54fb17a102e59008e7f7bb0be0049a17a817ddcfcc65345497eba42c82a',
  36:'1de4028674ac2d76aebee1d72c52b652dbe3a70502c1a26e7c1a6851ba23585d',
  34:'861bce668a3a76baaeeb8f372afba5a309250cefb2254ca67f36df19a42dfe5c',
  37:'92c79f0892853bf4f6b1b7a0b335cd700aaa27ec5f61ab74e28dadc23f8a92bc',
  38:'ac27b56c9cbca11c431174db636dbc65f3e4d04203bbadb2dbaca1d7edb2413c',
  322:'1dd92a7bb226432b2461340c5f647566942de588fadf25c67e67a93109bbec03',
  35:'5dd2441de6505f6686e14dc5d5f8b9cf72ef630e7b6ae6c8bf38e9c407656eb0',
  33:'5d1108d0c47a3cd2a996d7c3d3bb9f844e3e39369634340db9d2ab76c0d93bec',
}

export function publicAlbum(root,required=false){
 const dir=['src/anniversary','.demo/album'].map(folder=>join(root,folder)).find(path=>existsSync(path))
 if(!dir&&!required)return new Map()
 if(!dir)throw Error('Album AXCN tidak ada. Siapkan 13 foto sebelum merilis.')
 const files=new Map()
 for(const id of publicIds){
  const file=id+'.jpg'
  const contents=readFileSync(join(dir,file))
  if(createHash('sha256').update(contents).digest('hex')!==approved[id]){
   throw Error('Foto '+file+' berbeda dari arsip yang disetujui. Periksa sebelum rilis.')
  }
  files.set('album/'+file,contents)
 }
 return files
}
