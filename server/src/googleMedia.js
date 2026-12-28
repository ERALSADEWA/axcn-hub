import { createCipheriv,createDecipheriv,randomBytes } from 'node:crypto'

const api='https://www.googleapis.com'
const scopes={
 drive:'https://www.googleapis.com/auth/drive.file',
 youtube:'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly'
}
export function ensure(ok,message,status=400){
 if(!ok)throw Object.assign(new Error(message),{status})
}
export function config(env=process.env){
 const {AXCN_GOOGLE_CLIENT_ID:client,AXCN_GOOGLE_CLIENT_SECRET:secret,AXCN_GOOGLE_KEY:key,
  AXCN_GOOGLE_OWNER_ID:owner,AXCN_GOOGLE_ORIGIN:origin,AXCN_DRIVE_EMAIL:email,AXCN_YOUTUBE_CHANNEL_ID:channel}=env
 if(!client||!secret||!owner||!/^[a-f0-9]{64}$/i.test(key??'')||!/^https:\/\/[a-z0-9.-]+$/i.test(origin??''))return null
 return {client,secret,key:Buffer.from(key,'hex'),owner,origin,redirect:origin+'/api/google-return',email:email?.trim().toLowerCase(),channel}
}
export function seal(cfg,context,value){
 const iv=randomBytes(12)
 const cipher=createCipheriv('aes-256-gcm',cfg.key,iv)
 cipher.setAAD(Buffer.from(context))
 return Buffer.concat([iv,cipher.update(value,'utf8'),cipher.final(),cipher.getAuthTag()]).toString('base64url')
}
export function unseal(cfg,context,token){
 const data=Buffer.from(token,'base64url')
 const decipher=createDecipheriv('aes-256-gcm',cfg.key,data.subarray(0,12))
 decipher.setAAD(Buffer.from(context))
 decipher.setAuthTag(data.subarray(-16))
 return Buffer.concat([decipher.update(data.subarray(12,-16)),decipher.final()]).toString()
}
async function google(url,options={}){
 try{
  return await fetch(url,{...options,signal:AbortSignal.timeout(25000),redirect:'manual'})
 }catch{
  throw Object.assign(Error('Google belum merespons. Coba lagi.'),{status:504})
 }
}
async function json(url,options){
 const res=await google(url,options)
 const body=await res.json().catch(()=>null)
 ensure(res.ok&&body,'Google menolak permintaan. Periksa izin, kuota dan koneksi akun.',424)
 return body
}
async function token(cfg,fields){
 return json('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({
  client_id:cfg.client,client_secret:cfg.secret,...fields
 })})
}
const auth=access=>({Authorization:'Bearer '+access})
export function grantMatches(cfg,g){
 return g.service==='drive'?!!cfg.email&&g.label===cfg.email:g.service==='youtube'&&!!cfg.channel&&g.destination===cfg.channel
}
export function oauth(cfg,query){
 return {
  async start(actor,service){
   ensure(actor.role==='admin'&&actor.accountId===cfg.owner,'Hanya pengelola Google AXCN.',403)
   ensure(service==='drive'?cfg.email:service==='youtube'&&cfg.channel,'Tujuan belum diatur.',409)
   const state=randomBytes(32).toString('base64url')
   await query('DELETE FROM google_states WHERE expires<=unixepoch() OR (account_id=? AND service=?)',[actor.accountId,service])
   await query('INSERT INTO google_states(nonce,account_id,service,expires) VALUES (?,?,?,unixepoch()+600)',[state,actor.accountId,service])
   return {url:'https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams({
    client_id:cfg.client,redirect_uri:cfg.redirect,response_type:'code',scope:scopes[service],
    state,access_type:'offline',prompt:'select_account consent',...(service==='drive'?{login_hint:cfg.email}:{})
   })}
  },
  async finish(actor,{state,code}){
   ensure(actor.role==='admin'&&actor.accountId===cfg.owner,'Hanya pengelola Google AXCN.',403)
   ensure(typeof state==='string'&&state.length===43,'Ulangi koneksi akun.')
   const [pending]=await query('DELETE FROM google_states WHERE nonce=? AND account_id=? AND expires>unixepoch() RETURNING service',[state,actor.accountId])
   ensure(pending&&typeof code==='string'&&code,'Izin Google belum diberikan.')
   const {service}=pending
   const {access_token,refresh_token,scope}=await token(cfg,{grant_type:'authorization_code',redirect_uri:cfg.redirect,code})
   ensure(access_token&&refresh_token&&scopes[service].split(' ').every(s=>scope?.split(' ').includes(s)),'Izin Google belum lengkap.',424)
   const headers=auth(access_token)
   let destination,label
   if(service==='youtube'){
    const {items}=await json(api+'/youtube/v3/channels?part=snippet&mine=true',{headers})
    ensure(items?.length===1&&items[0].id===cfg.channel,'Channel tidak sesuai.',403)
    destination=items[0].id
    label=items[0].snippet.title
   }else{
    const {user}=await json(api+'/drive/v3/about?fields=user(emailAddress)',{headers})
    label=user?.emailAddress?.toLowerCase()
    ensure(label&&label===cfg.email,'Akun Drive tidak sesuai.',403)
    const [old]=await query('SELECT destination FROM google_grants WHERE service=? AND label=?',[service,label])
    const folder=old?await json(api+'/drive/v3/files/'+old.destination+'?fields=id,trashed,shared,mimeType',{headers}):
     await json(api+'/drive/v3/files?fields=id,trashed,shared,mimeType',{method:'POST',headers:{...headers,'Content-Type':'application/json'},
      body:JSON.stringify({name:'AXCN Banten - Arsip',mimeType:'application/vnd.google-apps.folder'})})
    ensure(folder.id&&!folder.trashed&&!folder.shared&&folder.mimeType==='application/vnd.google-apps.folder','Folder arsip harus privat.',409)
    destination=folder.id
   }
   await query(`INSERT INTO google_grants(service,destination,label,sealed) VALUES(?,?,?,?)
    ON CONFLICT(service) DO UPDATE SET destination=excluded.destination,label=excluded.label,sealed=excluded.sealed,updated=unixepoch()`,
    [service,destination,label,seal(cfg,service+':'+destination,refresh_token)])
  }
 }
}
export async function accessFor(cfg,grant){
 ensure(grant&&grantMatches(cfg,grant),'Hubungkan ulang akun Google yang sesuai.',409)
 const refresh_token=unseal(cfg,grant.service+':'+grant.destination,grant.sealed)
 const result=await token(cfg,{grant_type:'refresh_token',refresh_token})
 ensure(result.access_token,'Izin Google habis.',424)
 return result.access_token
}
export function uploadLocation(value,service){
 ensure(typeof value==='string'&&value.startsWith('https://'),'Sesi unggah tidak tersedia.',424)
 const url=new URL(value)
 const path=service==='drive'?'/upload/drive/v3/files':'/upload/youtube/v3/videos'
 ensure(['https://www.googleapis.com','https://youtube.googleapis.com','https://content.googleapis.com'].includes(url.origin)
  &&url.pathname===path&&!url.username&&!url.password&&url.searchParams.has('upload_id'),'Tujuan unggah tidak sesuai.',424)
 return url.href
}
export async function beginFile(access,grant,file){
 const video=grant.service==='youtube'
 if(!video){
  const folder=await json(api+'/drive/v3/files/'+grant.destination+'?fields=shared,trashed,mimeType',{headers:auth(access)})
  ensure(!folder.shared&&!folder.trashed&&folder.mimeType==='application/vnd.google-apps.folder','Periksa privasi folder Drive.',409)
 }
 const path=video?'/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status&notifySubscribers=false':
  '/upload/drive/v3/files?uploadType=resumable&fields=id'
 const metadata=video?{snippet:{title:file.title,description:file.description},status:{privacyStatus:file.visibility,
  selfDeclaredMadeForKids:file.kids}}:{name:file.title+'.'+file.extension,parents:[grant.destination],mimeType:file.mime}
 const res=await google(api+path,{method:'POST',headers:{...auth(access),'Content-Type':'application/json; charset=UTF-8',
  'X-Upload-Content-Type':file.mime,'X-Upload-Content-Length':String(file.bytes)},body:JSON.stringify(metadata)})
 ensure(res.ok,'Google belum menerima unggahan. Periksa kuota dan izin.',424)
 return uploadLocation(res.headers.get('location'),grant.service)
}
export async function sendPart(url,file,chunk,access){
 const end=file.sent+chunk.length
 const result=await google(uploadLocation(url,file.service),{method:'PUT',body:chunk,headers:{
  ...auth(access),'Content-Type':file.mime,'Content-Range':'bytes '+file.sent+'-'+(end-1)+'/'+file.bytes
 }})
 if(result.status===308){
  ensure(end<file.bytes&&result.headers.get('range')==='bytes=0-'+(end-1),'Posisi unggahan berubah. Periksa arsip.',409)
  return {sent:end}
 }
 ensure(result.ok&&end===file.bytes,'Google menolak berkas. Periksa format dan kuota.',424)
 const item=await result.json()
 const youtube=file.service==='youtube'
 ensure((youtube?/^[\w-]{11}$/:/^[\w-]+$/).test(item.id??''),'Hasil unggahan tidak lengkap.',424)
 return {sent:end,fileId:item.id,visibility:youtube?item.status?.privacyStatus??'private':'private'}
}
