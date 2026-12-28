import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { config,oauth,seal,uploadLocation } from '../src/googleMedia.js'
import { mediaStore,mediaInput } from '../src/mediaStore.js'
import { uploadGoogle } from '../../src/googleUpload.js'

const actor={accountId:'owner',role:'admin'}
const cfg=config({AXCN_GOOGLE_CLIENT_ID:'client',AXCN_GOOGLE_CLIENT_SECRET:'secret',AXCN_GOOGLE_OWNER_ID:actor.accountId,
 AXCN_GOOGLE_KEY:'ec'.repeat(32),AXCN_GOOGLE_ORIGIN:'https://axcn.test',AXCN_DRIVE_EMAIL:'owner@example.com',AXCN_YOUTUBE_CHANNEL_ID:'UCdemo'})
const file={service:'youtube',destination:cfg.channel,visibility:'private',kids:false,title:'Uji',description:'Contoh',consent:true,mime:'video/mp4',bytes:2097172}
function setup(t){
 const db=new DatabaseSync(':memory:')
 db.exec("CREATE TABLE accounts (id TEXT PRIMARY KEY); INSERT INTO accounts VALUES ('owner')")
 db.exec(readFileSync(new URL('../migrations/008_google_media.sql',import.meta.url),'utf8'))
 t.after(()=>db.close())
 const query=async(sql,params=[])=>db.prepare(sql).all(...params)
 return {db,query,store:mediaStore(cfg,query,actor)}
}
test('Google dinonaktifkan tanpa konfigurasi dan unggahan hanya untuk pengurus',()=>{
 assert.equal(config({}),null)
 for(const user of [null,{...actor,role:'member'},{...actor,role:'guest'}])assert.throws(()=>mediaStore(cfg,null,user))
 for(const patch of [{service:'drive'},{kids:null},{consent:false},{visibility:'other'},{mime:'image/png'},{bytes:129*1024*1024}])assert.throws(()=>mediaInput({...file,...patch}))
 assert.throws(()=>uploadLocation('https://other.test/upload/youtube/v3/videos?upload_id=1','youtube'))
})
test('OAuth Drive sekali pakai, folder privat dan respons portal bebas token',async t=>{
 const {db,query,store}=setup(t)
 const auth=oauth(cfg,query)
 const state=new URL((await auth.start(actor,'drive')).url).searchParams.get('state')
 const data={state,code:'sample'}
 const mock=t.mock.method(globalThis,'fetch',async url=>{
  if(url.includes('/token'))return Response.json({scope:'https://www.googleapis.com/auth/drive.file',access_token:'access',refresh_token:'refresh-sample'})
  if(url.includes('/about'))return Response.json({user:{emailAddress:cfg.email}})
  return Response.json({id:'folder',mimeType:'application/vnd.google-apps.folder',shared:false})
 })
 await auth.finish(actor,data)
 await assert.rejects(auth.finish(actor,data))
 assert.equal(mock.mock.callCount(),3)
 const panel=await store.dashboard()
 assert.equal(panel.connected[0].destination,'folder')
 assert.doesNotMatch(JSON.stringify(panel),/sealed|refresh-sample/)
 assert.doesNotMatch(db.prepare('SELECT sealed FROM google_grants').get().sealed,/refresh-sample/)
 const picture={service:'drive',destination:'folder',bytes:20,mime:'image/jpeg',title:'Uji',consent:true}
 mock.mock.mockImplementation(async(url,opt)=>{
  if(url.includes('/token'))return Response.json({access_token:'access'})
  if(url.includes('/upload/')&&opt.method==='POST'){
   assert.deepEqual(JSON.parse(opt.body).parents,['folder'])
   return new Response(null,{headers:{location:'https://www.googleapis.com/upload/drive/v3/files?upload_id=u'}})
  }
  if(opt.method==='PUT')return Response.json({id:'photo'})
  return Response.json({mimeType:'application/vnd.google-apps.folder',shared:false})
 })
 const {id}=await store.start(picture)
 await assert.rejects(store.part(id,0,Buffer.alloc(20)))
 const bytes=Buffer.alloc(20)
 bytes.write('ffd8ff',0,'hex')
 assert.equal((await store.part(id,0,bytes)).fileId,'photo')
})
test('Unggah video dua bagian, patuhi privasi hasil YouTube dan hapus sesi selesai',async t=>{
 const {query,store,db}=setup(t)
 await query('INSERT INTO google_grants(service,destination,label,sealed) VALUES(?,?,?,?)',['youtube',cfg.channel,'AXCN',seal(cfg,'youtube:'+cfg.channel,'token')])
 const ranges=[]
 t.mock.method(globalThis,'fetch',async(url,opt)=>{
  if(url.includes('/token'))return Response.json({access_token:'access'})
  if(opt.method==='POST'){
   assert.equal(JSON.parse(opt.body).status.privacyStatus,'unlisted')
   return new Response(null,{headers:{location:'https://www.googleapis.com/upload/youtube/v3/videos?upload_id=test'}})
  }
  ranges.push(opt.headers['Content-Range'])
  return ranges.length===1?new Response(null,{status:308,headers:{range:'bytes=0-2097151'}}):Response.json({id:'abcdefghijk',status:{privacyStatus:'private'}})
 })
 await assert.rejects(store.start({...file,destination:'other'}))
 const {id,partSize}=await store.start({...file,visibility:'unlisted'})
 const bytes=Buffer.alloc(partSize)
 bytes.write('ftyp',4)
 await assert.rejects(store.part(id,1,bytes))
 assert.equal((await store.part(id,0,bytes)).sent,partSize)
 assert.equal((await store.part(id,0,bytes)).sent,partSize)
 const done=await store.part(id,partSize,Buffer.alloc(20))
 assert.deepEqual(ranges,['bytes 0-2097151/2097172','bytes 2097152-2097171/2097172'])
 assert.equal(done.visibility,'private')
 assert.equal((await store.dashboard()).files[0].fileId,done.fileId)
 assert.equal(db.prepare('SELECT session FROM google_uploads').get().session,null)
})
test('Klien hanya mengirim potongan ke portal dengan header sesi dan CSRF',async t=>{
 const progress=[]
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.equal(options.headers['X-AXCN-Request'],'portal')
  assert.equal(options.credentials,'same-origin')
  if(url==='/api/google-media')return Response.json({id:'test',partSize:2097152})
  assert.equal(url,'/api/google-chunk')
  const sent=Number(options.headers['X-Upload-Offset'])+options.body.size
  return Response.json({sent,...(sent===file.bytes?{fileId:'done'}:{})})
 })
 await uploadGoogle(new Blob([Buffer.alloc(file.bytes)],{type:file.mime}),file,n=>progress.push(n))
 assert.deepEqual(progress,[99,100])
})

test('Korwil dan Superadmin lain bisa mengunggah tanpa boleh mengganti akun Google',async t=>{
 const {query}=setup(t)
 for(const role of ['korwil','admin']){
  const staff={role,accountId:'other'}
  const panel=await mediaStore(cfg,query,staff).dashboard()
  assert.equal(panel.enabled,true)
  assert.equal(panel.canConnect,false)
  await assert.rejects(oauth(cfg,query).start(staff,'drive'),e=>e.status===403)
 }
 assert.equal((await mediaStore(cfg,query,actor).dashboard()).canConnect,true)
})
