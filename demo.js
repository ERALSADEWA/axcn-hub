import {capacityOf,planChanges,correction,waitNumber,eventInput,collectAnswers,controlEvent,attendance,describeEvent,canHost,todayWIB} from './server/src/eventRules.js'
export const areas=['Kota Tangerang','Tangkab','Serci']
export function normalizeArea(area){
 return /^Serci [12]$/i.test(area)?'Serci':area
}
export function seed(){
 return {
  members:['Raka Pradana','Ayu Lestari','Bayu Putra','Sinta Dewi','Dian Ramadhan','Hana Putri','Rizki Maulana','Lia Utami'].map((name,i)=>({id:String(i),name,area:areas[[0,1,2,2,0,1,2,2][i]],car:['Avanza','Xenia','Xenia','Avanza','Xenia','Avanza','Avanza','Xenia'][i]})),
  posts:[
   {id:'a',author:'Pengurus Regional',tag:'Pengumuman',title:'Persiapan kopdar akhir tahun',body:'Kita kumpul di Tangerang pukul 08.00 WIB. Bawa tumbler dan kursi lipat kalau ada. Jangan lupa konfirmasi kehadiran di menu Acara.',likes:[],comments:[]},
   {id:'b',author:'Korwil Kota Tangerang',tag:'Tips',title:'Sebelum berangkat konvoi',body:'Cek tekanan ban, lampu, dan persediaan air radiator. Bagikan tips persiapanmu di kolom komentar.',likes:[],comments:[]}],
  events:[
   {id:'kopdar',name:'Kopdar Regional Banten',type:'Kopdar',date:'2026-12-27',time:'08.00',place:'Tangerang',required:true},
   {id:'kopsan',name:'Kopsan sore',type:'Kopsan',date:'2027-01-02',time:'16.00',place:'Serang'},
   {id:'tour',name:'Touring pesisir Anyer',type:'Touring',date:'2027-01-10',time:'06.30',place:'Anyer',extra:true}],
  registrations:[]
 }
}
function check(ok,message='Akses ditolak'){if(!ok) throw new Error(message)}
function field(v,max=80){check(typeof v==='string' && v.trim() && v.length<=max,'Periksa isian formulir.');return v.trim()}
const baseRoles = {member:'0',admin:'1',korwil:'4'}
export const correctionReasons=['Nama tidak cocok','Wilayah tidak cocok','Mobil tidak cocok','Nomor anggota tidak cocok','Email perlu dikonfirmasi','Kemungkinan data ganda']
// Contoh isian formulir yang tetap melekat ke ID anggota awal, terpisah dari akun login.
const sampleForms=new Map([
 ['0',['BNT-101','ax001@example.com']],
 ['1',['BNT-102','ax002@example.com']],
 ['2',[null,'bayu@example.com']],
 ['3',['BNT-104',null]],
 ['4',['BNT-105','ax005@example.com']],
 ['5',[null,null]],
 ['6',['BNT-107','ax007@example.com']],
 ['7',['BNT-108','ax008@example.com']]
])
function demoAccounts(db){
 if(!db.accounts){
  db.accounts=Object.entries(baseRoles).map(([key,id])=>({key,id}))
 }
 // Dua anggota fiktif mewakili dua koordinator untuk wilayah yang sama.
 for(const id of ['6','7']){
  if(db.members.some(m=>m.id===id&&m.area==='Serci')&&!db.accounts.some(a=>a.id===id))
   db.accounts.push({key:'user-'+id,id})
 }
 return db.accounts.map(account=>{
  const member=db.members.find(m=>m.id===account.id)
  if(!member)return null
  const number=String(db.members.indexOf(member)+1).padStart(3,'0')
  return {...account,name:member.name,login:'AX-'+number,email:'ax'+number+'@example.com'}
 }).filter(Boolean)
}
// Identitas simulasi yang dipilih pengguna, bukan autentikasi produksi.
export function handle(db,role,method,path,input={}){
 for(const member of db.members)member.area=normalizeArea(member.area)
 const accounts=demoAccounts(db)
 if(method==='POST'&&path==='demo-login'){
  const value=field(input.identifier).toLowerCase()
  const matches=accounts.filter(a=>[a.login.toLowerCase(),a.email,a.name.toLowerCase()].includes(value))
  check(matches.length===1,'Gunakan ID atau email demo yang terdaftar dan unik.')
  return {key:matches[0].key}
 }
 const account=accounts.find(a=>a.key===role)
 const actor=account?.id
 const me=db.members.find(m=>m.id===actor)
 const korwil=role==='korwil'||(me?.area==='Serci'&&['6','7'].includes(actor))
 const staff=role==='admin'||korwil
 const viewer={id:actor,role:korwil?'korwil':role}
 const canReview=m=>me&&m&&(role==='admin'||(korwil&&me.area===m.area))&&sampleForms.has(m.id)
 if(method==='GET'){
  if(path==='accounts'){
   check(role==='admin')
   return db.members.map(m=>({id:m.id,name:m.name,area:m.area,login:accounts.find(a=>a.id===m.id)?.login}))
  }
  if(path==='profile')return me?{korwil,login:account.login,email:account.email,name:me.name,area:me.area,car:me.car}:null
  if(path==='members') return db.members.map(member=>{
   const {id,name,area,car}=member
   const row={name,area,car}
   if(canReview(member)){
    const [membershipNumber,email]=sampleForms.get(id)
    row.intake={membershipNumber,email,consent:true}
    row.memberId=id
    row.review=db.reviews?.[id]??{status:'pending',version:0}
   }
   return row
  })
  if(path==='events')return db.events.map(e=>{
   const rows=db.registrations.filter(r=>r.event===e.id)
   const index=rows.findIndex(r=>r.actor===actor)
   return describeEvent({method:'qr',revision:0,...e,planning:true},viewer,index<0?null:{...rows[index],position:index+1},rows.length,rows.filter(r=>r.attendedAt).length)
  })
  if(path==='posts') return db.posts.map(({likes,...p})=>({...p,count:likes.length,liked:likes.includes(actor)}))
 }
 check(method==='POST'&&me)
 if(path==='member-reviews'){
  const member=db.members.find(m=>m.id===input.memberId)
  check(canReview(member))
  const previous=db.reviews?.[member.id]??{status:'pending',version:0}
  check(input.version===previous.version,'Data telah berubah. Muat ulang data sebelum meninjau lagi.')
  const {status,reason}=input
  check(previous.status==='pending'?['verified','correction'].includes(status):status==='pending','Status tinjauan tidak valid.')
  if(status==='correction')check(correctionReasons.includes(reason),'Pilih alasan koreksi.')
  db.reviews??={}
  db.reviews[member.id]={status,version:previous.version+1,reviewer:account.login,at:new Date().toISOString(),
   ...(status==='correction'&&{reason})}
 } else if(path==='accounts'){
  check(role==='admin')
  check(db.members.some(m=>m.id===input.id),'Anggota tidak ditemukan.')
  check(!accounts.some(a=>a.id===input.id),'Akun sudah tersedia.')
  db.accounts.push({id:input.id,key:'user-'+input.id})
 } else if(path==='members'){
  check(staff && areas.includes(input.area) && (role==='admin'||input.area===me.area))
  check(['Avanza','Xenia','Ertiga'].includes(input.car),'Mobil tidak dikenal.')
  db.members.push({id:'member-'+db.members.length,name:field(input.name),area:input.area,car:input.car})
 } else if(path==='posts'){
  check(staff)
  db.posts.unshift({id:'post-'+db.posts.length,title:field(input.title),body:field(input.body,800),author:role==='admin'?'Pengurus Regional':'Korwil '+me.area,tag:'Pengumuman',comments:[],likes:[]})
 } else if(path==='likes'||path==='comments'){
  const p=db.posts.find(p=>p.id===input.id)
  check(p,'Postingan tidak ditemukan.')
  if(path==='comments')p.comments.push({name:me.name,text:field(input.text,300)})
  else p.likes=[...new Set(p.likes.filter(id=>id!==actor).concat(input.like?[actor]:[]))]
 } else if(path==='events'){
  if(input.action==='create'){
   check(staff)
   const event={...eventInput(input),capacity:capacityOf(input.capacity),revision:0,id:'kegiatan-'+db.events.length,owner:actor}
   db.events.unshift(event)
   return {ok:true,id:event.id}
  }
  const event=db.events.find(e=>e.id===input.id)
  check(event,'Acara tidak ditemukan.')
  event.method??='qr'
  const rows=db.registrations.filter(r=>r.event===event.id)
  const place=r=>waitNumber(event.capacity,rows.indexOf(r)+1)
  check(!event.cancelled||input.action==='roster','Kegiatan sudah dibatalkan.')
  if(input.action==='edit'||input.action==='cancel'){
   check(canHost(event,viewer))
   Object.assign(event,planChanges(event,input,rows.length,rows.some(r=>r.attendedAt)))
  }else if(input.action==='leave'){
   const mine=rows.find(r=>r.actor===actor)
   check(mine&&!mine.attendedAt&&event.date>=todayWIB(),'Keikutsertaan tidak dapat dibatalkan.')
   db.registrations=db.registrations.filter(r=>r!==mine)
  }else if(input.action==='correct'){
   check(canHost(event,viewer))
   const row=rows.find(r=>r.actor===input.participant)
   const change=correction(event,input,row,place(row))
   ;(db.attendanceChanges??=[]).push({actor,event:event.id,participant:row.actor,previous:row.attendedAt,...change})
   Object.assign(row,{attendedAt:change.at,reason:change.reason})
  }else if(input.action==='attend'){
   const mine=rows.find(r=>r.actor===actor)
   check(mine,'Daftar lebih dulu untuk mengisi absensi.')
   check(!place(mine),'Masih dalam daftar tunggu.')
   mine.attendedAt??=attendance(event,input)
  }else if(input.action==='roster'){
   check(canHost(event,viewer))
   return rows.map(r=>{
    const {name,car,area}=db.members.find(m=>m.id===r.actor)
    const person=accounts.find(a=>a.id===r.actor)
    const details=Object.fromEntries((event.profileFields??[]).map(k=>[k,person?.[k]]))
    return {name,area,car,participant:r.actor,waiting:place(r),reason:r.reason,...details,answers:r.answers??{},attendedAt:r.attendedAt,passengers:r.passengers}
   })
  }else{
   const renew=input.action==='renew'
   if(renew)check(event.open&&event.code&&event.code===input.previous,'Absensi berubah. Perbarui daftar.')
   Object.assign(event,controlEvent(event,viewer,renew?'open':input.action))
  }
 } else if(path==='registrations'){
  const event=db.events.find(e=>e.id===input.id)
  check(event,'Acara tidak ditemukan.')
  check(!event.cancelled,'Kegiatan sudah dibatalkan.')
  check((input.revision??0)===(event.revision??0),'Kegiatan berubah. Perbarui daftar dan periksa kembali formulir.')
  if(db.registrations.some(r=>r.actor===actor&&r.event===event.id))return {exists:true}
  const passengers=Number(input.passengers)
  if(event.extra)check(input.passengers!==''&&Number.isInteger(passengers)&&passengers>=0&&passengers<=6,'Isi jumlah penumpang 0–6.')
  if(event.owner)check(event.date>=todayWIB(),'Pendaftaran ditutup.')
  db.registrations.push({actor,event:event.id,answers:collectAnswers(event,input),...(event.extra?{passengers,car:me.car}:{})})
 } else throw Error('Rute tidak tersedia.')
 return {ok:true}
}
