import React,{useState} from 'react'
import EventTools from './EventTools.jsx'
import DateBlock from './DateBlock.jsx'
import {upcoming} from './portal.js'

export default function Events({events,focus,save,me,logout}){
 const [view,choose]=useState('Semua')
 const active=upcoming(events)
 const ended=events.filter(e=>!active.includes(e)).sort((a,b)=>b.date.localeCompare(a.date))
 const tabs=['Semua','Mendatang',...(me?['Terdaftar']:[]),'Selesai']
 const shown=[...active,...ended].filter(e=>view==='Semua'||(view==='Terdaftar'?e.registered:view==='Mendatang'?active.includes(e):ended.includes(e)))
 return <><h1>Acara</h1>
  <div className="feed-filter" role="group" aria-label="Filter acara">
   {tabs.map(t=><button key={t} aria-pressed={view===t} onClick={()=>choose(t)}>{t}</button>)}
  </div>
  {focus&&!events.some(e=>e.id===focus)&&<p role="status">Acara yang dituju tidak tersedia. Pilih agenda lainnya.</p>}
  {!shown.length&&<p className="panel">Belum ada acara pada pilihan ini.</p>}
  {shown.sort((a,b)=>Number(b.id===focus)-Number(a.id===focus)).map(e=><article key={e.id} className={e.id===focus?'event-focus':''}>
   <div className="row"><DateBlock event={e}/><div><h2>{e.name}</h2><small>{e.place} · {e.time} WIB</small></div></div>
   {ended.includes(e)?<p>Acara selesai{e.registered?' · Kamu terdaftar':''}</p>:<>
    <p>{e.required?'Wajib untuk semua anggota. Kehadiran dicatat di lokasi.':'Keikutsertaan sukarela.'}</p>
    {e.registered?<strong role="status">{e.required?'Kehadiran sudah dikonfirmasi':'Sudah terdaftar'}</strong>:!me?<button className="link" onClick={logout}>Masuk untuk mendaftar →</button>:<form onSubmit={ev=>{
     ev.preventDefault()
     save('registrations',{id:e.id,...Object.fromEntries(new FormData(ev.currentTarget))})
    }}>
     <p>Data untuk panitia · {me.name}{e.extra?' · '+me.car:''}</p>
     {e.extra&&<label>Jumlah penumpang selain pengemudi<input type="number" name="passengers" min="0" max="6" required/></label>}
     <button className="primary">{e.required?'Konfirmasi hadir':'Daftar'}</button>
    </form>}
   </>}
   <EventTools event={e}/>
  </article>)}
 </>
}
