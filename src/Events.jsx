import React,{useState} from 'react'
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
 const join=()=>save('registrations',{id:e.id})
 function submit(ev){
  ev.preventDefault()
  const data=new FormData(ev.currentTarget)
  save('registrations',{id:e.id,answers:Object.fromEntries(fields.map(q=>[q.key,data.get(q.key)])),...(e.extra?{passengers:data.get('passengers')}:{})})
 }
 return <div className="registration">
  <small>Untuk panitia · {[me.name,me.area,me.car,...(e.profileFields??[]).map(k=>me[k])].filter(Boolean).join(' · ')}</small>
  {fields.length===0&&!e.extra?<button className="primary" onClick={join}>Saya ikut</button>:
   !expanded?<button className="primary" onClick={()=>expand(true)}>Saya ikut · {e.extra?'Jumlah penumpang':fields.length+' pertanyaan'}</button>:
   <form className="answer-fields" onSubmit={submit}>
    {e.extra&&<label>Jumlah penumpang selain pengemudi<input required name="passengers" type="number" min="0" max="6"/></label>}
    {fields.map(q=><label key={q.key}>{q.label}{q.required?'':' (opsional)'}
     {q.type==='select'?<select name={q.key} required={q.required} defaultValue=""><option value="">Pilih jawaban</option>{q.options.map(v=><option key={v}>{v}</option>)}</select>:
      <input name={q.key} required={q.required} type={q.type} min={q.type==='number'?0:undefined} max={q.type==='number'?999999999:undefined} maxLength={300}/>}
    </label>)}
    <div className="activity-actions"><button className="primary">Kirim pendaftaran</button><button type="button" onClick={()=>expand(false)}>Batal</button></div>
   </form>}
 </div>
}

function Activity({event:e,me,ended,logout,save,roster,refresh,featured}){
 const [failed,hide]=useState(false)
 const image=e.type==='Touring'?40:e.type==='Kopsan'?38:e.type==='Anniversary'?321:311
 const cover=(online||trial||import.meta.env.DEV)?'/album/'+image+'.jpg':globalThis.AXCN_ALBUM?.[image]
 return <article className={'activity'+(featured?' lead-activity':'')+(ended?' ended':'')}>
  {featured&&cover&&!failed&&<figure><img src={cover} alt="" onError={()=>hide(true)}/><figcaption>Arsip AXCN Banten</figcaption></figure>}
  <div className="activity-content">
   <div className="activity-title"><DateBlock event={e}/><div>
    <small>{e.type}{e.required?' · Wajib':''}{e.date===todayWIB()?' · Hari ini':''}</small>
    <h2>{e.name}</h2>
   </div></div>
   <div className="activity-when"><Icon name="Acara"/>{dateLabel.format(new Date(e.date+'T12:00:00+07:00'))} · {e.time} WIB</div>
   <div className="activity-when"><Icon name="pin"/>{e.place}</div>
   {e.version===2&&<div className="activity-count"><Icon name="Anggota"/>{e.count} ikut · {e.present} hadir
    {e.open&&<strong>Absensi dibuka</strong>}
   </div>}
   {ended?<p>Acara selesai{e.attendedAt?' · Hadir':e.registered?' · Terdaftar':''}</p>:
    e.registered?<div className="joined"><strong role="status">✓ Sudah terdaftar</strong>
     {e.version===2?<CheckIn {...{event:e,save,refresh}}/>:<small>Ikuti arahan panitia saat tiba di lokasi.</small>}
    </div>:!me?<button className="link" onClick={logout}>Masuk untuk mendaftar →</button>:<Registration event={e} me={me} save={save}/>}
   {e.manage&&<HostPanel {...{event:e,save,roster,refresh}}/>}
   {!e.id.startsWith('kegiatan-')&&<EventTools event={e}/>}
  </div>
 </article>
}

export default function Events({events,focus,role,...ctx}){
 const [view,choose]=useState('Semua')
 const [creating,create]=useState(false)
 const active=upcoming(events)
 const ended=events.filter(e=>!active.includes(e)).sort((a,b)=>b.date.localeCompare(a.date))
 const tabs=['Semua','Mendatang',...(ctx.me?['Terdaftar']:[]),'Selesai']
 const shown=[...active,...ended].filter(e=>view==='Semua'||(view==='Terdaftar'?e.registered:view==='Mendatang'?active.includes(e):ended.includes(e)))
 shown.sort((a,b)=>Number(b.id===focus)-Number(a.id===focus))
 const staff=['admin','korwil'].includes(role)
 const ready=!online||events.length===0||events.some(e=>e.version===2)
 return <section className="activities">
  <div className="activity-heading"><div><h1>Acara</h1><small>{active.length} agenda mendatang{ctx.me?' · '+active.filter(e=>e.registered).length+' kamu ikuti':''}</small></div>
   <div className="activity-actions">
    <button className="activity-outline" onClick={ctx.refresh}>Perbarui</button>
    {staff&&ready&&!creating&&<button className="primary" onClick={()=>{choose('Semua');create(true)}}>+ Buat kegiatan</button>}
   </div>
  </div>
  {staff&&!ready&&<p>Pembuatan kegiatan tersedia di mode uji sampai API kegiatan diperbarui.</p>}
  {creating&&<ActivityForm save={ctx.save} cancel={()=>create(false)}/>}
  <div className="feed-filter" role="group" aria-label="Filter acara">
   {tabs.map(t=><button key={t} aria-pressed={view===t} onClick={()=>choose(t)}>{t}</button>)}
  </div>
  {focus&&!events.some(e=>e.id===focus)&&<p role="status">Acara yang dituju tidak tersedia. Pilih agenda lainnya.</p>}
  {!shown.length&&<p className="panel">Belum ada acara pada pilihan ini.</p>}
  <div className="activity-list">{shown.map((e,i)=>
    <Activity key={e.id} {...ctx} event={e} featured={!i&&!ended.includes(e)} ended={ended.includes(e)}/>)}
  </div>
 </section>
}
