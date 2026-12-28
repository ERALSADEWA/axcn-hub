import { randomUUID } from 'node:crypto'
import { ensure,grantMatches,accessFor,seal,unseal,beginFile,sendPart } from './googleMedia.js'

const partSize=2*1024*1024
const formats={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','video/mp4':'mp4','video/quicktime':'mov','video/webm':'webm'}
export function mediaInput(input){
 const {service,mime,bytes,visibility,kids}=input
 const title=typeof input.title==='string'?input.title.trim():''
 const description=input.description??''
 ensure(input.consent===true,'Konfirmasi izin unggah.')
 ensure(['drive','youtube'].includes(service)&&typeof mime==='string'&&Object.hasOwn(formats,mime),'Format tidak didukung.')
 const video=mime.startsWith('video/')
 ensure((service==='youtube')===video,'Pilih Drive untuk foto atau YouTube untuk video.')
 ensure(Number.isSafeInteger(bytes)&&bytes>=12&&bytes<=(video?128:4)*1024*1024,'Ukuran berkas di luar batas.')
 ensure(title&&title.length<=100&&!/[<>\x00-\x1f]/.test(title),'Periksa judul berkas.')
 if(service==='youtube'){
  ensure(typeof description==='string'&&Buffer.byteLength(description)<=5000&&!/[<>]/.test(description),'Periksa deskripsi video.')
  ensure(['private','unlisted','public'].includes(visibility)&&typeof kids==='boolean','Tentukan privasi dan penonton video.')
 }
 return {service,mime,bytes,title,description,visibility,kids,extension:formats[mime]}
}
function matches(bytes,mime){
 const at=(pos,label)=>bytes.toString('ascii',pos,pos+label.length)===label
 switch(mime){
  case 'image/jpeg':return bytes.subarray(0,3).toString('hex')==='ffd8ff'
  case 'image/png':return bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a'
  case 'image/webp':return at(0,'RIFF')&&at(8,'WEBP')
  case 'video/webm':return bytes.subarray(0,4).toString('hex')==='1a45dfa3'
  case 'video/mp4':case 'video/quicktime':return at(4,'ftyp')
  default:return false
 }
}
export function isOwner(cfg,actor){
 return !!cfg&&actor?.role==='admin'&&actor.accountId===cfg.owner
}
export function canUpload(cfg,actor){
 return !!cfg&&!!actor?.accountId&&['korwil','admin'].includes(actor.role)
}
export function mediaStore(cfg,query,actor){
 ensure(canUpload(cfg,actor),'Hanya Superadmin dan Korwil.',403)
 const owner=actor.accountId
 return {
  async dashboard(){
   const grants=await query('SELECT service,destination,label FROM google_grants')
   const connected=grants.filter(g=>grantMatches(cfg,g))
   const files=await query(`SELECT service,destination,title,file_id AS fileId,visibility,created FROM google_uploads
     WHERE account_id=? AND file_id IS NOT NULL AND created>unixepoch()-2592000 ORDER BY created DESC LIMIT 25`,[owner])
   return {enabled:true,canConnect:isOwner(cfg,actor),configured:{drive:!!cfg.email,youtube:!!cfg.channel},
    connected:connected.map(g=>g.service==='drive'&&!isOwner(cfg,actor)?{...g,label:'Arsip privat AXCN'}:g),
    files:files.filter(f=>connected.some(g=>g.service===f.service&&g.destination===f.destination))}
  },
  async start(input){
   const file=mediaInput(input)
   const [grant]=await query('SELECT * FROM google_grants WHERE service=?',[file.service])
   ensure(grant&&grant.destination===input.destination&&grantMatches(cfg,grant),'Tujuan berubah. Periksa lagi.',409)
   await query('DELETE FROM google_uploads WHERE created<unixepoch()-2592000 OR (created<unixepoch()-1800 AND file_id IS NULL)')
   const id=randomUUID()
   const reserved=await query(`INSERT INTO google_uploads(id,account_id,service,destination,title,mime,bytes)
    SELECT ?,?,?,?,?,?,? WHERE (SELECT count(*) FROM google_uploads WHERE account_id=? AND created>unixepoch()-86400)<20 RETURNING id`,
    [id,owner,file.service,grant.destination,file.title,file.mime,file.bytes,owner])
   ensure(reserved.length,'Batas 20 unggahan per hari tercapai.',429)
   const access=await accessFor(cfg,grant)
   const url=await beginFile(access,grant,file)
   const session=seal(cfg,id,JSON.stringify({url,access}))
   await query('UPDATE google_uploads SET session=? WHERE id=?',[session,id])
   return {id,partSize}
  },
  async part(id,offset,chunk){
   ensure(typeof id==='string'&&id.length===36&&Number.isSafeInteger(offset)&&Buffer.isBuffer(chunk),'Potongan tidak valid.')
   const [file]=await query(`SELECT u.*,g.label FROM google_uploads u JOIN google_grants g
    ON u.service=g.service AND u.destination=g.destination WHERE u.id=? AND u.account_id=? AND u.created>unixepoch()-1800`,[id,owner])
   ensure(file&&grantMatches(cfg,file),'Sesi unggah tidak tersedia.',404)
   if(offset<file.sent)return {sent:file.sent,fileId:file.file_id,visibility:file.visibility}
   ensure(file.session&&file.sent===offset&&chunk.length===Math.min(partSize,file.bytes-offset),'Urutan unggahan tidak cocok.',409)
   if(!offset)ensure(matches(chunk,file.mime),'Isi berkas tidak cocok dengan jenis yang dipilih.')
   const {url,access}=JSON.parse(unseal(cfg,id,file.session))
   const result=await sendPart(url,file,chunk,access)
   const updated=await query(`UPDATE google_uploads SET sent=?,file_id=?,visibility=?,session=?
     WHERE id=? AND sent=? AND session IS NOT NULL RETURNING id`,
    [result.sent,result.fileId??null,result.visibility??null,result.fileId?null:file.session,id,offset])
   ensure(updated.length,'Unggahan berubah. Periksa riwayat.',409)
   return result
  }
 }
}
