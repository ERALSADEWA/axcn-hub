import React,{useEffect,useRef,useState} from 'react'
import {locate,qrPath} from './checkin.js'
import {todayWIB} from '../server/src/eventRules.js'
import {downloadRoster} from './rosterExport.js'
import {trial} from './api.js'

const stamp=value=>new Date(value).toLocaleTimeString('id-ID',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit'})+' WIB'
function ShowQR({event,renew}){
 const latest=useRef(renew)
 latest.current=renew
 useEffect(()=>{
  if(!event.planning)return
  const timer=setTimeout(()=>{
   if(!document.hidden)latest.current()
  },Math.max(0,event.until-Date.now()))
  return ()=>clearTimeout(timer)
 },[event.code,event.until,event.planning])
 const [now,tick]=useState(Date.now)
 const path=React.useMemo(()=>qrPath(event.code),[event.code])
 useEffect(()=>{
  const timer=setInterval(()=>tick(Date.now()),1000)
  return ()=>clearInterval(timer)
 },[])
 const left=Math.ceil((event.until-now)/1000)
 if(left<=0)return <p role="status">Kode kedaluwarsa. Perbarui QR untuk melanjutkan.</p>
 return <div className="activity-qr">
  <svg viewBox="0 0 29 29" shapeRendering="crispEdges" role="img" aria-label="QR absensi"><rect width="29" height="29" fill="white"/><path fill="black" d={path}/></svg>
  <div><small>Kode absensi</small><strong>{event.code}</strong><small>Berlaku {left} detik lagi</small>
   {event.planning&&<small>QR berganti otomatis saat panel ini terlihat.</small>}
   {trial&&<small>Catat kode, lalu ganti peran di tab ini untuk mencoba absensi.</small>}</div>
 </div>
}

function Scanner({onCode,cancel}){
 const ref=useRef(null)
 const [error,fail]=useState('')
 useEffect(()=>{
  let stream,timer,stop=false
  function release(){stream?.getTracks().forEach(t=>t.stop())}
  async function scan(){
   try{
    const detector=new BarcodeDetector({formats:['qr_code']})
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})
    if(stop)return release()
    const video=ref.current
    video.srcObject=stream
    await video.play()
    async function read(){
     if(stop)return
     try{
      const items=await detector.detect(video)
      if(stop)return
      const match=items.find(x=>/^[0-9A-F]{10}$/.test(x.rawValue))
      if(match){release();onCode(match.rawValue);return}
      timer=setTimeout(read,300)
     }catch{release();if(!stop)fail('QR belum terbaca. Ketik kode di bawah.')}
    }
    read()
   }catch{release();if(!stop)fail('Kamera tidak tersedia. Ketik kode dari panitia.')}
  }
  scan()
  return ()=>{stop=true;clearTimeout(timer);release()}
 },[])
 return <div>{error?<p role="alert">{error}</p>:<video ref={ref} muted playsInline aria-label="Kamera pemindai QR"/>}
  <button className="link" type="button" onClick={cancel}>Tutup kamera</button></div>
}

export function CheckIn({event,save,refresh}){
 const [busy,wait]=useState(false)
 const [error,fail]=useState('')
 const [camera,scan]=useState(false)
 const [code,set]=useState('')
 async function attend(){
  wait(true);fail('')
  try{
   const proof=event.method==='gps'?await locate():{code}
   if(await save('events',{action:'attend',id:event.id,...proof}))set('')
  }catch(e){fail(e.message)}finally{wait(false)}
 }
 if(event.attendedAt)return <strong className="attended">✓ Hadir pukul {stamp(event.attendedAt)}</strong>
 if(event.date!==todayWIB())return <small>Saat tiba, buka acara ini lagi. Panitia akan membuka absensi.</small>
 if(!event.open)return <div className="activity-actions"><small>Absensi belum dibuka atau sudah berakhir.</small><button className="link" onClick={refresh}>Cek lagi</button></div>
 return <div className="checkin">
  {event.method==='gps'?<>
   <p>Bagikan lokasi sekali untuk mengecek jarak maksimal 100 m dari titik kumpul. Koordinatmu tidak disimpan.</p>
   <button className="primary" disabled={busy} onClick={attend}>{busy?'Memeriksa lokasi…':'Absen dengan lokasi'}</button>
  </>:<form onSubmit={e=>{e.preventDefault();scan(false);attend()}}>
   <p>{code.length===10?'Kode siap. Pilih Catat kehadiran.':'Minta kode yang sedang ditampilkan panitia. Masukkan huruf dan angka di bawah.'}</p>
   {camera?<Scanner cancel={()=>scan(false)} onCode={v=>{set(v);scan(false)}}/>:
    typeof BarcodeDetector!=='undefined'&&<button className="activity-outline" type="button" onClick={()=>scan(true)}>Pindai QR panitia</button>}
   <label>Kode 10 karakter dari panitia<input value={code} autoComplete="off" required pattern="[0-9A-Fa-f]{10}" maxLength={10} onChange={e=>set(e.target.value.replace(/\s/g,'').toUpperCase())}/></label>
   <button className="primary" disabled={busy}>Catat kehadiran</button>
  </form>}
  {error&&<p role="alert">{error} Jika masih kesulitan, minta bantuan panitia di tempat.</p>}
 </div>
}

function Correction({event,row,save}){
 const [ask,edit]=useState(false)
 if(!ask)return <button className="link" onClick={()=>edit(true)}>{row.attendedAt?'Koreksi kehadiran':'Tandai hadir'}</button>
 return <form className="confirm-action" onSubmit={async e=>{
  e.preventDefault()
  const reason=new FormData(e.currentTarget).get('reason').trim()
  if(await save('events',{action:'correct',id:event.id,participant:row.participant,previous:row.attendedAt??null,present:!row.attendedAt,reason}))edit(false)
 }}>
  <p>{row.attendedAt?'Hapus tanda hadir untuk ':'Catat kehadiran '}{row.name}?</p>
  <label>Alasan perubahan<input name="reason" maxLength={180} required/></label>
  <div className="activity-actions"><button className="primary">Simpan perubahan absen</button>
   <button type="button" onClick={()=>edit(false)}>Kembali</button></div>
 </form>
}

export function HostPanel({event,save,roster,refresh,start}){
 const [opened,reveal]=useState(false)
 const [ask,confirm]=useState(false)
 const [status,select]=useState('Semua')
 const editable=event.planning&&!event.cancelled&&!event.present&&event.date>=todayWIB()
 const state=r=>r.waiting?'Antrean':r.attendedAt?'Hadir':'Belum absen'
 const [rows,show]=useState(null)
 const [error,fail]=useState('')
 const [busy,wait]=useState(false)
 const [query,filter]=useState('')
 async function load(){
  wait(true);fail('')
  try{
   const result=await roster(event.id)
   if(!Array.isArray(result))throw Error('Daftar peserta belum tersedia.')
   show(result)
  }catch(e){show(null);fail(e.message)}finally{wait(false)}
 }
 useEffect(()=>{if(opened)load()},[opened,event.count,event.queued,event.present,event.revision])
 const shown=rows?.filter(r=>(status==='Semua'||state(r)===status)&&(r.name+' '+r.area).toLowerCase().includes(query.trim().toLowerCase()))
 const control=action=>save('events',{id:event.id,action})
 return <details className="host-tools" onToggle={e=>{reveal(e.currentTarget.open);confirm(false);show(null)}}>
  <summary>Panitia · Daftar peserta dan absensi</summary>
  {opened&&<div className="host-inner">
   <div className="activity-actions">
    {editable&&<button className="activity-outline" onClick={()=>start(event,true)}>Ubah kegiatan</button>}
    <button className="activity-outline" onClick={()=>start(event)}>Salin kegiatan</button>
    {editable&&!ask&&<button className="link" onClick={()=>confirm(true)}>Batalkan kegiatan</button>}
   </div>
   {editable&&ask&&<div className="confirm-action">
    <p>Batalkan {event.name} untuk semua peserta? Pembatalan ini permanen.</p>
    <div className="activity-actions"><button className="primary" onClick={()=>confirm(false)}>Tetap adakan</button>
     <button onClick={()=>save('events',{id:event.id,revision:event.revision,action:'cancel'})}>Ya, batalkan kegiatan</button></div>
   </div>}
   <div className="activity-actions">
    <strong>{event.method==='gps'?'Lokasi · 100 m':'Kode QR'}</strong>
    {event.cancelled?null:event.date===todayWIB()?<>
     {(!event.open||event.method==='qr')&&<button className="primary" onClick={()=>control('open')}>{event.open?'Perbarui QR':'Buka absensi'}</button>}
     {event.open&&<button className="activity-outline" onClick={()=>control('close')}>Tutup absensi</button>}
    </>:<small>Absensi hanya tersedia pada hari kegiatan.</small>}
   </div>
   {event.open&&event.code&&<ShowQR renew={()=>save('events',{action:'renew',id:event.id,previous:event.code})} key={event.code} event={event}/>}
   {event.center&&<small>Titik kumpul {event.center.lat}, {event.center.lng}</small>}
   <div className="activity-actions"><b>{rows?.filter(r=>!r.waiting).length??event.count} peserta · {rows?.filter(r=>r.attendedAt).length??event.present} hadir</b>
    <button className="link" disabled={busy} onClick={()=>{load();refresh()}}>{busy?'Memuat…':'Perbarui daftar'}</button></div>
   {error&&<p role="alert">{error}</p>}
   {rows?.length>0&&<>
    <div className="activity-actions">
     <button className="activity-outline" onClick={()=>downloadRoster(event,rows)}>Unduh semua peserta (Excel)</button>
     <small>Tanpa email, ID login, dan jawaban formulir. Simpan untuk panitia.</small>
    </div>
    <label>Status peserta<select value={status} onChange={e=>select(e.target.value)}>{['Semua','Hadir','Belum absen','Antrean'].map(x=><option key={x}>{x}</option>)}</select></label>
    <input type="search" aria-label="Cari peserta" placeholder="Cari nama atau wilayah" value={query} onChange={e=>filter(e.target.value)}/></>}
   {shown?.length===0&&<small>{rows.length?'Peserta tidak ditemukan.':'Belum ada yang mendaftar.'}</small>}
   {shown?.map((r,i)=><div className="roster-row" key={r.participant??i}>
    <strong>{r.name}</strong><small>{r.area} · {r.car} · {r.waiting?'Antrean '+r.waiting:r.attendedAt?'Hadir '+stamp(r.attendedAt):'Belum absen'}</small>
    {r.email&&<small>Email · {r.email}</small>}
    {r.login&&<small>ID login · {r.login}</small>}
    {r.passengers!=null&&<small>Penumpang · {r.passengers}</small>}
    {event.questions?.map(q=><small key={q.key}>{q.label} · {r.answers[q.key]||'—'}</small>)}
    {r.reason&&<small>Koreksi terakhir · {r.reason}</small>}
    {event.planning&&!event.cancelled&&!r.waiting&&event.date<=todayWIB()&&<Correction key={r.attendedAt} event={event} row={r} save={save}/>}
   </div>)}
  </div>}
 </details>
}
