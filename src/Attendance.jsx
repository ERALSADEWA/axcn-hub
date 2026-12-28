import React,{useEffect,useRef,useState} from 'react'
import {locate,qrPath} from './checkin.js'
import {todayWIB} from '../server/src/eventRules.js'
import {trial} from './api.js'

const stamp=value=>new Date(value).toLocaleTimeString('id-ID',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit'})+' WIB'
function ShowQR({event}){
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
 if(event.date!==todayWIB())return <small>Absensi dibuka panitia pada hari kegiatan.</small>
 if(!event.open)return <div className="activity-actions"><small>Absensi belum dibuka atau sudah berakhir.</small><button className="link" onClick={refresh}>Cek lagi</button></div>
 return <div className="checkin">
  {event.method==='gps'?<>
   <p>Bagikan lokasi sekali untuk mengecek jarak maksimal 100 m dari titik kumpul. Koordinatmu tidak disimpan.</p>
   <button className="primary" disabled={busy} onClick={attend}>{busy?'Memeriksa lokasi…':'Absen dengan lokasi'}</button>
  </>:<form onSubmit={e=>{e.preventDefault();scan(false);attend()}}>
   {camera?<Scanner cancel={()=>scan(false)} onCode={v=>{set(v);scan(false)}}/>:
    typeof BarcodeDetector!=='undefined'&&<button className="activity-outline" type="button" onClick={()=>scan(true)}>Pindai QR panitia</button>}
   <label>Kode 10 karakter dari panitia<input value={code} autoComplete="off" required pattern="[0-9A-Fa-f]{10}" maxLength={10} onChange={e=>set(e.target.value.trim().toUpperCase())}/></label>
   <button className="primary" disabled={busy}>Catat kehadiran</button>
  </form>}
  {error&&<p role="alert">{error}</p>}
 </div>
}

export function HostPanel({event,save,roster,refresh}){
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
 useEffect(()=>{if(rows)load()},[event.count,event.present])
 const shown=rows?.filter(r=>(r.name+' '+r.area).toLowerCase().includes(query.trim().toLowerCase()))
 const control=action=>save('events',{id:event.id,action})
 return <details className="host-tools" onToggle={e=>{if(e.currentTarget.open)load();else show(null)}}>
  <summary>Panitia · Daftar peserta dan absensi</summary>
  <div className="host-inner">
   <div className="activity-actions">
    <strong>{event.method==='gps'?'Lokasi · 100 m':'Kode QR'}</strong>
    {event.date===todayWIB()?<>
     {(!event.open||event.method==='qr')&&<button className="primary" onClick={()=>control('open')}>{event.open?'Perbarui QR':'Buka absensi'}</button>}
     {event.open&&<button className="activity-outline" onClick={()=>control('close')}>Tutup absensi</button>}
    </>:<small>Absensi hanya tersedia pada hari kegiatan.</small>}
   </div>
   {event.open&&event.code&&<ShowQR key={event.code} event={event}/>}
   {event.center&&<small>Titik kumpul {event.center.lat}, {event.center.lng}</small>}
   <div className="activity-actions"><b>{rows?.length??event.count} peserta · {rows?.filter(r=>r.attendedAt).length??event.present} hadir</b>
    <button className="link" disabled={busy} onClick={()=>{load();refresh()}}>{busy?'Memuat…':'Perbarui daftar'}</button></div>
   {error&&<p role="alert">{error}</p>}
   {rows?.length>0&&<input type="search" aria-label="Cari peserta" placeholder="Cari nama atau wilayah" value={query} onChange={e=>filter(e.target.value)}/>}
   {shown?.length===0&&<small>{rows.length?'Peserta tidak ditemukan.':'Belum ada yang mendaftar.'}</small>}
   {shown?.map((r,i)=><div className="roster-row" key={i}>
    <strong>{r.name}</strong><small>{r.area} · {r.car} · {r.attendedAt?'Hadir '+stamp(r.attendedAt):'Belum absen'}</small>
    {r.email&&<small>Email · {r.email}</small>}
    {r.login&&<small>ID login · {r.login}</small>}
    {r.passengers!=null&&<small>Penumpang · {r.passengers}</small>}
    {event.questions?.map(q=><small key={q.key}>{q.label} · {r.answers[q.key]||'—'}</small>)}
   </div>)}
  </div>
 </details>
}
