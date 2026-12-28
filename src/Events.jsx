import React,{useEffect,useRef,useState} from 'react'
import {online,trial} from './api.js'
import EventTools from './EventTools.jsx'
import DateBlock from './DateBlock.jsx'
import Icon from './Icon.jsx'
import {upcoming} from './portal.js'
import ActivityForm from './ActivityForm.jsx'
import {CheckIn,HostPanel} from './Attendance.jsx'
import {todayWIB} from '../server/src/eventRules.js'
import './styles/activities.css'

const dateLabel=new Intl.DateTimeFormat('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Jakarta'})
function Registration({event:e,me,save}){
 const [expanded,expand]=useState(false)
 const fields=e.questions??[]
 const label=e.capacity&&e.count>=e.capacity?"Masuk daftar tunggu":"Saya ikut"
 const join=()=>save('registrations',{id:e.id,revision:e.revision})
 function submit(ev){
  ev.preventDefault()
  const data=new FormData(ev.currentTarget)
  save('registrations',{id:e.id,revision:e.revision,answers:Object.fromEntries(fields.map(q=>[q.key,data.get(q.key)])),...(e.extra?{passengers:data.get('passengers')}:{})})
 }
 return <div className="registration">
  <small>Untuk panitia · {[me.name,me.area,me.car,...(e.profileFields??[]).map(k=>me[k])].filter(Boolean).join(' · ')}</small>
  {fields.length===0&&!e.extra?<button className="primary" onClick={join}>{label}</button>:
   !expanded?<button className="primary" onClick={()=>expand(true)}>{label} · {e.extra?'Jumlah penumpang':fields.length+' pertanyaan'}</button>:
   <form className="answer-fields" onSubmit={submit}>
    {e.extra&&<label>Jumlah penumpang selain pengemudi<input required name="passengers" type="number" min="0" max="6"/></label>}
    {fields.map(q=><label key={q.key}>{q.label}{q.required?'':' (opsional)'}
     {q.type==='select'?<select name={q.key} required={q.required} defaultValue=""><option value="">Pilih jawaban</option>{q.options.map(v=><option key={v}>{v}</option>)}</select>:
      <input name={q.key} required={q.required} type={q.type} min={q.type==='number'?0:undefined} max={q.type==='number'?999999999:undefined} maxLength={300}/>}
    </label>)}
    <div className="activity-actions"><button className="primary">{label==="Saya ikut"?"Kirim pendaftaran":label}</button><button type="button" onClick={()=>expand(false)}>Batal</button></div>
   </form>}
 </div>
}

function Leave({event,save}){
 const [ask,confirm]=useState(false)
 const label=event.waiting?'Keluar dari antrean':'Batalkan pendaftaran'
 if(!ask)return <button className="link" onClick={()=>confirm(true)}>{label}</button>
 return <div className="confirm-action">
  <p>{label} untuk {event.name}? Jika mendaftar lagi, urutan Anda akan berubah.</p>
  <div className="activity-actions"><button className="primary" onClick={()=>confirm(false)}>Tetap ikut</button>
   <button onClick={()=>save('events',{action:'leave',id:event.id})}>Ya, batalkan</button></div>
 </div>
}
function Activity({event:e,me,ended,logout,save,roster,refresh,featured,start,target}){
 const [failed,hide]=useState(false)
 const image=e.type==='Touring'?40:e.type==='Kopsan'?38:e.type==='Anniversary'?321:311
 const cover=(online||trial||import.meta.env.DEV)?'/album/'+image+'.jpg':globalThis.AXCN_ALBUM?.[image]
 return <article className={'activity'+(featured?' lead-activity':'')+(ended?' ended':'')}>
  {featured&&cover&&!failed&&<figure><img src={cover} alt="" onError={()=>hide(true)}/><figcaption>Arsip AXCN Banten</figcaption></figure>}
  <div className="activity-content">
   <div className="activity-title" ref={target} tabIndex={target?-1:undefined}><DateBlock event={e}/><div>
    <small>{e.type}{e.required?' · Wajib':''}{e.date===todayWIB()?' · Hari ini':''}</small>
    <h2>{e.name}</h2>
   </div></div>
   <div className="activity-when"><Icon name="Acara"/>{dateLabel.format(new Date(e.date+'T12:00:00+07:00'))} · {e.time} WIB</div>
   <div className="activity-when"><Icon name="pin"/>{e.place}</div>
   {e.version===2&&<div className="activity-count"><Icon name="Anggota"/>{e.count}{e.capacity?" dari "+e.capacity:""} ikut · {e.present} hadir{e.queued?" · "+e.queued+" menunggu":""}
    {e.open&&<strong>Absensi dibuka</strong>}
   </div>}
   {e.cancelled?<p className="cancelled">Acara dibatalkan. Anda tidak perlu datang.</p>:ended?<p>Acara selesai{e.attendedAt?' · Hadir':e.registered?' · Tidak hadir':e.waiting?' · Tidak mendapat tempat':''}</p>:
    e.waiting?<div className="joined"><strong role="status">Daftar tunggu nomor {e.waiting}</strong>
     <p>Tempat penuh. Saat ada tempat, peserta pertama di antrean otomatis terdaftar.</p>
     <button className="primary" onClick={refresh}>Cek apakah sudah terdaftar</button>
    </div>:e.registered?<div className="joined"><strong role="status">✓ Sudah terdaftar</strong>
     {e.version===2?<CheckIn {...{event:e,save,refresh}}/>:<small>Ikuti arahan panitia saat tiba di lokasi.</small>}
    </div>:!me?<button className="link" onClick={logout}>Masuk untuk mendaftar →</button>:me.staffOnly?null:<Registration key={e.revision} event={e} me={me} save={save}/>}
   {!ended&&e.planning&&(e.registered||e.waiting>0)&&!e.attendedAt&&<Leave event={e} save={save}/>}
   {e.manage&&<HostPanel start={start} {...{event:e,save,roster,refresh}}/>}
   {!e.cancelled&&!e.id.startsWith('kegiatan-')&&<EventTools event={e}/>}
  </div>
 </article>
}

export default function Events({events,focus,role,...ctx}){
 const [view,choose]=useState('Semua')
 const [creating,create]=useState(false)
 const target=useRef(null)
 const [day,pick]=useState('')
 function start(source,editing=false){
  choose('Semua');pick('');create({source,editing});window.scrollTo(0,0)
 }
 useEffect(()=>{
  if(!focus||creating)return
  const frame=requestAnimationFrame(()=>{
   const title=target.current
   title?.focus({preventScroll:true})
   title?.scrollIntoView({block:'start'})
  })
  return ()=>cancelAnimationFrame(frame)
 },[focus,creating])
 const active=upcoming(events)
 const ended=events.filter(e=>!active.includes(e)).sort((a,b)=>b.date.localeCompare(a.date))
 const participant=ctx.me&&!ctx.me.staffOnly
 const tabs=['Semua','Mendatang',...(participant?['Acara saya']:[]),'Selesai']
 const shown=[...active,...ended].filter(e=>!day||e.date===day).filter(e=>view==='Semua'||(view==='Acara saya'?e.registered||e.waiting:view==='Mendatang'?active.includes(e):ended.includes(e)))
 shown.sort((a,b)=>Number(b.id===focus)-Number(a.id===focus))
 const staff=['admin','korwil'].includes(role)
 const ready=!online||events.length===0||events.some(e=>e.version===2)
 if(creating)return <section className="activities"><ActivityForm {...creating} planning={!online||events.some(e=>e.planning)} save={ctx.save} cancel={()=>create(false)}/></section>
 return <section className="activities">
  <div className="activity-heading"><div><h1>Acara</h1><small>{active.length} agenda mendatang{participant?' · '+active.filter(e=>e.registered).length+' kamu ikuti':''}</small></div>
   <div className="activity-actions">
    <button className="activity-outline" onClick={ctx.refresh}>Perbarui</button>
    {staff&&ready&&!creating&&<button className="primary" onClick={()=>start()}>+ Buat kegiatan</button>}
   </div>
  </div>
  {staff&&!ready&&<p>Pembuatan kegiatan tersedia di mode uji sampai API kegiatan diperbarui.</p>}
  {participant&&<p className="activity-guide">Pilih <b>Saya ikut</b> untuk mendaftar. Saat tiba, buka <b>Acara saya</b> untuk absen.</p>}
  <div className="calendar-choice"><label>Pilih tanggal<input type="date" value={day} onChange={e=>pick(e.target.value)}/></label>
   {day&&<button onClick={()=>pick('')}>Semua tanggal</button>}</div>
  <div className="feed-filter" role="group" aria-label="Filter acara">
   {tabs.map(t=><button key={t} aria-pressed={view===t} onClick={()=>choose(t)}>{t}</button>)}
  </div>
  {focus&&!events.some(e=>e.id===focus)&&<p role="status">Acara yang dituju tidak tersedia. Pilih agenda lainnya.</p>}
  {!shown.length&&<p className="panel">Belum ada acara pada pilihan ini.</p>}
  <div className="activity-list">{shown.map((e,i)=>
    <Activity target={focus===e.id?target:null} start={start} key={e.id} {...ctx} event={e} featured={!i&&!ended.includes(e)} ended={ended.includes(e)}/>)}
  </div>
 </section>
}
