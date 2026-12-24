import React, {useState, useRef, useEffect} from 'react'
import {areas, seed} from '../demo.js'
import {online,request} from './api.js'
import banten from './assets/banten.jpg'
import gold from './assets/gold.jpg'
import national from './assets/nusantara.jpg'
import './styles/public.css'

const identity = [
  ['Emblem regional Banten', gold],
  ['Logo AXCN Banten', banten],
  ['Avanza Xenia Community Nusantara', national]
]
const milestones = [[28,'Deklarasi AXCN Banten'],[31,'Ulang tahun pertama'],[311,'Ulang tahun kedua'],[32,'Ulang tahun ketiga'],[321,'Ulang tahun keempat']]
const archive = [
  ...milestones.map(([id,title])=>[id,title,'Sejarah']),
  [40,'Kopdar regional Banten','Kopdar'],[36,'Kopdar anggota','Kopdar'],[34,'Kopdar religi','Kopdar'],
  [37,'Kopsan gabungan','Kopsan'],[38,'Kopi santai bersama anggota','Kopsan'],
  [322,'Santunan anak yatim','Sosial'],[35,'Halalbihalal','Sosial'],[33,'Ulang tahun AXSI Tangerang Raya','Silaturahmi']
]
const dateFormat = new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'short',year:'numeric'})

function Gallery({items}) {
  const [category,filter] = useState('Semua')
  const [index,select] = useState(0)
  const dialog = useRef(null)
  const visible = items.filter(item=>category==='Semua'||item[2]===category)
  const [title,src] = visible[index]
  const step = delta=>select(i=>(i+delta+visible.length)%visible.length)
  return <section className="ax-width ax-section" id="galeri">
    <small>02 / Galeri</small><h2>Dokumentasi AXCN</h2>
    <div className="ax-tabs">{['Semua',...new Set(items.map(i=>i[2]))].map(c=>
      <button key={c} aria-pressed={category===c} onClick={()=>{filter(c);select(0)}}>{c}</button>)}</div>
    <div className="ax-grid">{visible.map(([name,url],i)=>
      <button key={name} onClick={()=>{select(i);dialog.current.showModal()}}>
        <img src={url} loading="lazy" alt=""/><span>{name} ↗</span>
      </button>)}</div>
    <dialog aria-label="Pratinjau galeri" ref={dialog} onKeyDown={e=>{
      if(e.key==='ArrowLeft')step(-1)
      if(e.key==='ArrowRight')step(1)
    }}>
      <button onClick={()=>dialog.current.close()}>Tutup ×</button>
      <img src={src} alt={title}/>
      <div className="ax-line"><button aria-label="Sebelumnya" onClick={()=>step(-1)}>←</button>
        <span aria-live="polite">{title} · {index+1}/{visible.length}</span>
        <button aria-label="Berikutnya" onClick={()=>step(1)}>→</button></div>
    </dialog>
  </section>
}

export default function PublicHome({album=globalThis.AXCN_ALBUM||{}}) {
  const [events,setEvents]=useState(()=>online?null:seed().events)
  const [failed,setFailed]=useState(false)
  const [retry,setRetry]=useState(0)
  useEffect(()=>{
    if(!online)return
    let active=true
    setFailed(false)
    request('guest','events').then(list=>{
      if(!Array.isArray(list))throw Error('Agenda tidak tersedia')
      if(active)setEvents(list)
    }).catch(()=>{if(active)setFailed(true)})
    return ()=>{active=false}
  },[retry])
  const photos = archive.filter(([id])=>album[id]).map(([id,title,category])=>[title,album[id],category])
  const items = [...photos,...identity.map(item=>[...item,'Identitas'])]
  const [year,setYear] = useState(0)
  const [id,caption] = milestones[year]
  return <div className="ax-site" id="komunitas">
    <div className="ax-width ax-line ax-top">
      <a href="#komunitas"><img src={banten} alt="AXCN Banten"/></a>
      <div role="navigation" aria-label="Situs publik">{['Komunitas','Sejarah','Galeri','Agenda'].map(link=>
        <a key={link} href={'#'+link.toLowerCase()}>{link}</a>)}</div>
      <a className="ax-action" href="#portal">Portal anggota ↗</a>
    </div>
    <div className="ax-cover">
      <img src={gold} alt="Emblem Banten dengan badak dan mercusuar"/>
      <div className="ax-width">
        <small>Avanza Xenia Community Nusantara</small>
        <h1>AXCN<br/><em>Banten</em></h1>
        <p>Tiga wilayah, satu keluarga. Dari kopi santai sampai touring, kami bertemu untuk berbagi cerita dan pengalaman di jalan.</p>
        <a className="ax-action" href="#galeri">Jelajahi galeri ↓</a>
        <a href="#agenda">Lihat agenda</a>
      </div>
    </div>
    <div className="ax-areas"><div className="ax-width">{areas.map(area=><strong key={area}>{area}</strong>)}</div></div>
    <section className="ax-width ax-section ax-history" id="sejarah">
      <div><small>01 / Sejarah</small><h2>Jejak regional Banten</h2>
        <p>Arsip komunitas mencatat deklarasi AXCN Banten dan empat perayaan ulang tahun regional. Di sela perayaan, anggota berkumpul lewat kopdar, kopsan, dan kegiatan sosial seperti santunan anak yatim.</p>
        {milestones.map(([,name],i)=><button key={name} aria-pressed={year===i} onClick={()=>setYear(i)}>
          <b>0{i+1}</b>{name}<span>→</span></button>)}
      </div>
      <figure><img src={album[id]||[banten,national,gold,banten,national][year]} alt={album[id]?caption:'Identitas AXCN'}/>
        <figcaption aria-live="polite">{caption}{!album[id]&&' · Ilustrasi logo'}</figcaption></figure>
    </section>
    <Gallery items={items}/>
    <section className="ax-width ax-section" id="agenda">
      <small>03 / Agenda simulasi</small><h2>Bertemu di Banten</h2>
      <p>Kopdar regional wajib untuk anggota. Kopsan bersifat opsional. Jadwal di bawah ini hanya untuk mencoba portal.</p>
      {failed?<p>Agenda belum tersedia. <button onClick={()=>setRetry(n=>n+1)}>Coba lagi</button></p>
       :!events?<p>Memuat agenda…</p>:events.length===0?<p>Belum ada agenda.</p>:events.map(event=><a className="ax-event" key={event.id} href="#acara">
        <time dateTime={event.date}>{dateFormat.format(new Date(event.date+'T12:00:00'))}</time>
        <strong>{event.name}</strong><span>{event.place} · {event.time} WIB</span><b>↗</b>
      </a>)}
    </section>
    <footer className="ax-width ax-line"><strong>AXCN Banten · Prototipe</strong><a href="#komunitas">Ke atas ↑</a></footer>
  </div>
}
