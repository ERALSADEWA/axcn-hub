// Dipakai bersama oleh API D1 dan simulasi peran di browser.
export const radius=100
export const todayWIB=(now=Date.now())=>new Date(now+7*3600000).toISOString().slice(0,10)
export function requireEvent(ok,message,status=400){
 if(!ok)throw Object.assign(new Error(message),{status})
}
function clean(value,max=100){
 requireEvent(typeof value==='string'&&value.trim()&&value.length<=max,'Lengkapi isian dan periksa panjang teks.')
 return value.trim()
}
function point(value){
 const {lat,lng}=value??{}
 requireEvent(Number.isFinite(lat)&&Math.abs(lat)<=90&&Number.isFinite(lng)&&Math.abs(lng)<=180,'Periksa lintang dan bujur titik kumpul.')
 return {lat,lng}
}
export function eventInput(input,now=Date.now()){
 const {date,time,method,questions}=input
 requireEvent(typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date),'Periksa tanggal kegiatan.')
 const d=new Date(date+'T00:00:00Z')
 requireEvent(typeof date==='string'&&!isNaN(d)&&d.toISOString().slice(0,10)===date&&date>=todayWIB(now),'Pilih hari ini atau tanggal mendatang.')
 requireEvent(typeof time==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(time),'Periksa jam kegiatan.')
 requireEvent(['qr','gps'].includes(method),'Pilih metode absensi.')
 requireEvent(Array.isArray(questions)&&questions.length<=10,'Maksimal 10 pertanyaan.')
 const profileFields=['email','login'].filter(k=>Array.isArray(input.profileFields)&&input.profileFields.includes(k))
 const seen=new Set()
 const fields=questions.map((q,i)=>{
  const label=clean(q?.label,100)
  const key=label.toLowerCase()
  requireEvent(!seen.has(key)&&!['nama','nama lengkap','wilayah','mobil','email','e-mail','email akun','id login'].includes(key),'Pertanyaan sudah ada di formulir atau profil.')
  seen.add(key)
  requireEvent(['text','number','select'].includes(q.type),'Jenis pertanyaan tidak tersedia.')
  const item={key:'q'+i,label,type:q.type,required:q.required===true}
  if(q.type==='select'){
   requireEvent(Array.isArray(q.options)&&q.options.length>=2&&q.options.length<=12,'Isi 2 sampai 12 pilihan jawaban.')
   item.options=q.options.map(o=>clean(o,60))
   requireEvent(new Set(item.options).size===item.options.length,'Hapus pilihan jawaban yang sama.')
  }
  return item
 })
 return {name:clean(input.name,90),place:clean(input.place,140),type:clean(input.type,32),date,time,
  required:input.required===true,method,center:method==='gps'?point(input.center):null,questions:fields,profileFields}
}
export function collectAnswers(event,input){
 const result={}
 for(const q of event.questions??[]){
  const v=input.answers?.[q.key]
  const value=typeof v==='string'?v.trim():''
  requireEvent(!q.required||value,'Lengkapi jawaban untuk '+q.label+'.')
  if(!value)continue
  requireEvent(value.length<=300,'Maksimal 300 karakter per jawaban.')
  if(q.type==='number')requireEvent(/^\d{1,9}$/.test(value),'Masukkan bilangan bulat dari 0 hingga 999999999.')
  if(q.type==='select')requireEvent(q.options.includes(value),'Pilih salah satu jawaban yang tersedia.')
  result[q.key]=value
 }
 return result
}
export function meters(a,b){
 const r=Math.PI/180
 const h=Math.sin((a.lat-b.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((a.lng-b.lng)*r/2)**2
 return 12742000*Math.asin(Math.min(1,Math.sqrt(h)))
}
export function canHost(e,actor){
 return actor?.role==='admin'||(actor?.role==='korwil'&&e.owner===actor.id)
}
export function controlEvent(e,actor,action,now=Date.now()){
 requireEvent(canHost(e,actor),'Hanya panitia kegiatan ini yang dapat mengatur absensi.',403)
 if(action==='close')return {open:false,code:null,until:null}
 requireEvent(action==='open'&&e.method&&e.date===todayWIB(now),'Absensi hanya bisa dibuka pada hari kegiatan.')
 const qr=e.method==='qr'
 return {open:true,code:qr?Array.from(crypto.getRandomValues(new Uint8Array(5)),n=>n.toString(16).padStart(2,'0')).join('').toUpperCase():null,until:qr?now+120000:null}
}
export function attendance(e,input,now=Date.now()){
 requireEvent(e.open&&e.date===todayWIB(now),'Absensi belum dibuka atau sudah ditutup.')
 if(e.method==='qr'){
  requireEvent(e.code&&now<e.until,'QR kedaluwarsa. Minta panitia memperbaruinya.')
  requireEvent(typeof input.code==='string'&&input.code.trim().toUpperCase()===e.code,'Kode tidak cocok dengan kegiatan ini.')
 }else{
  requireEvent(e.method==='gps'&&e.center,'Titik kumpul belum diatur.')
  const position=point(input)
  requireEvent(Number.isFinite(input.accuracy)&&input.accuracy>0&&input.accuracy<=50,'Akurasi GPS perlu 50 m atau lebih baik. Coba lagi di tempat terbuka.')
  requireEvent(Number.isFinite(input.timestamp)&&Math.abs(now-input.timestamp)<=60000,'Lokasi kedaluwarsa. Ambil lokasi lagi.')
  const distance=meters(e.center,position)
  requireEvent(distance<=radius+1e-7,'Jarak sekitar '+Math.ceil(distance)+' m. Dekati titik kumpul hingga maksimal 100 m.')
 }
 return now
}
export function describeEvent(event,actor,mine,count,present,now=Date.now()){
 const {owner,center,code,until,open,...visible}=event
 const manage=canHost(event,actor)
 const waiting=waitNumber(event.capacity,mine?.position)
 const live=!event.cancelled&&!!open&&event.date===todayWIB(now)&&(event.method==='gps'||until>now)
 return {...visible,version:2,manage,registered:!!mine&&!waiting,attendedAt:mine?.attendedAt??null,
  waiting,queued:waitNumber(event.capacity,count),count:Math.min(count,event.capacity??Infinity),present,
  open:live,...(manage&&live&&code?{code,until}:{}),...(manage&&center?{center}:{})}
}

export function capacityOf(value){
 if(value==null||value==='')return null
 requireEvent(Number.isInteger(value)&&value>=1&&value<=10000,'Isi kuota 1 sampai 10.000 atau kosongkan jika tanpa batas.')
 return value
}
export function planChanges(e,input,total,present){
 requireEvent(!e.cancelled&&!present&&e.date>=todayWIB(),'Kegiatan telah berakhir, dibatalkan, atau sudah ada yang hadir.')
 requireEvent((e.revision??0)===input.revision,'Acara sudah berubah. Perbarui daftar dan coba lagi.',409)
 const base={open:false,code:null,until:null,revision:input.revision+1}
 if(input.action==='cancel')return {...base,cancelled:true}
 requireEvent(input.action==='edit','Tindakan tidak dikenal.')
 const next=eventInput(input)
 const capacity=capacityOf(input.capacity)
 const confirmed=Math.min(total,e.capacity??Infinity)
 requireEvent(!capacity||capacity>=confirmed,'Kuota tidak boleh lebih kecil dari jumlah peserta yang mendapat tempat.')
 if(total){
  requireEvent(JSON.stringify(next.questions)===JSON.stringify(e.questions??[])&&
    JSON.stringify(next.profileFields)===JSON.stringify(e.profileFields??[]),
    'Sudah ada peserta. Pertanyaan dan data profil tidak dapat diubah.')
 }
 return {...base,...next,capacity}
}
export function correction(e,input,row,waiting){
 requireEvent(!e.cancelled&&e.date<=todayWIB()&&row&&!waiting,'Hanya peserta terdaftar pada hari acara atau setelahnya yang dapat dikoreksi.')
 requireEvent(typeof input.present==='boolean'&&input.present!==!!row.attendedAt&&input.previous===(row.attendedAt??null),
   'Status peserta sudah berubah. Perbarui daftar.',409)
 return {reason:clean(input.reason,180),at:input.present?Date.now():null}
}
export function waitNumber(capacity,position){
 return capacity&&position>capacity?position-capacity:0
}
