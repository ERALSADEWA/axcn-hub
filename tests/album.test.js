import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,mkdirSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {archive,publicIds,milestones,albumURLs,siteURL} from '../src/album.js'
import {publicAlbum} from '../src/album-release.js'

test('Arsip berisi 13 kegiatan yang disetujui, termasuk deklarasi dan empat anniversary',()=>{
 assert.deepEqual([...publicIds].sort((a,b)=>a-b),[28,31,32,33,34,35,36,37,38,40,311,321,322])
 assert.deepEqual(milestones.map(([id])=>id),[28,31,311,32,321])
 assert.equal(archive.filter(([,title,group])=>group==='Sosial').length,2)
 assert.equal(albumURLs(siteURL)[28],'https://axcn-banten-web.vercel.app/album/28.jpg')
})
test('Rilis menolak arsip kosong atau foto yang diganti tanpa persetujuan',t=>{
 const root=mkdtempSync(join(tmpdir(),'axcn-album-'))
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 assert.equal(publicAlbum(root).size,0)
 assert.throws(()=>publicAlbum(root,true),/13 foto/)
 const dir=join(root,'src','anniversary')
 mkdirSync(dir,{recursive:true})
 writeFileSync(join(dir,'28.jpg'),'foto lain')
 assert.throws(()=>publicAlbum(root,true),/berbeda/)
})
test('Berkas tambahan tidak ikut rilis meski ada di folder album',t=>{
 if(!existsSync('.demo/album')&&!existsSync('src/anniversary'))return t.skip('Arsip hanya tersedia di mesin rilis')
 const root=mkdtempSync(join(tmpdir(),'axcn-release-'))
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 const src=publicAlbum('.',true)
 mkdirSync(join(root,'.demo','album'),{recursive:true})
 for(const [name,contents] of src)writeFileSync(join(root,'.demo',name),contents)
 writeFileSync(join(root,'.demo/album/888.jpg'),'privat')
 assert.deepEqual([...publicAlbum(root,true).keys()],[...src.keys()])
})
