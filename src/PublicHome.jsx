import {getMedia,galleryItems} from './media.js'
import React, {useState, useRef, useEffect} from 'react'
import {areas, seed} from '../demo.js'
import {online,request} from './api.js'
import banten from './assets/banten.jpg'
import gold from './assets/gold.jpg'
import national from './assets/nusantara.jpg'
import './styles/public.css'

// These files exist only in the dedicated Vercel upload directory.
const featuredFiles=import.meta.glob('./anniversary/*.jpg',{eager:true,import:'default'})
const published=Object.fromEntries([31,311,32,321].map(id=>[id,featuredFiles['./anniversary/'+id+'.jpg']]))
const identity = [
  ['Emblem regional Banten', gold],
  ['Logo AXCN Banten', banten],
  ['Avanza Xenia Community Nusantara', national]
]
const milestones = [[28,'Deklarasi AXCN Banten'],[31,'Ulang tahun pertama'],[311,'Ulang tahun kedua'],[32,'Ulang tahun ketiga'],[321,'Ulang tahun keempat']]
const archive = [
  ...milestones.map(([id,title])=>[id,title,id===28?'Deklarasi':'Anniversary']),
  [40,'Kopdar regional Banten','Kopdar'],[36,'Kopdar anggota','Kopdar'],[34,'Kopdar religi','Kopdar'],
  [37,'Kopsan gabungan','Kopsan'],[38,'Kopi santai bersama anggota','Kopsan'],
  [322,'Santunan anak yatim','Sosial'],[35,'Halalbihalal','Sosial'],[33,'Ulang tahun AXSI Tangerang Raya','Silaturahmi']
]
const dateFormat = new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'short',year:'numeric'})

function Gallery({items}) {
  const groups=[...new Set(items.map(item=>item[2]))]
  const [category,filter] = useState('Semua')
  const [index,select] = useState(0)
  const dialog = useRef(null)
  const visible = items.filter(item=>category==='Semua'||item[2]===category)
  const [title,src] = visible[index]
  const step = delta=>select(i=>(i+delta+visible.length)%visible.length)
  return <section className="ax-width ax-section" id="galeri">
    <small>02 / Galeri</small><h2>Dokumentasi AXCN</h2>
    <div className="ax-tabs" role="group" aria-label="Album kegiatan">{['Semua',...groups].map(c=>
      <button key={c} aria-pressed={category===c} onClick={()=>{filter(c);select(0)}}>{c}</button>)}</div>
    <div role="status" className="ax-count">{category} · {visible.length} foto</div>
    <div className="ax-grid">{visible.map(([name,url],i)=>
      <button key={i} onClick={()=>{select(i);dialog.current.showModal()}}>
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

function Anniversary({photos}){
 const [selected,setSelected]=useState(0)
 const dialog=useRef(null)
 const touch=useRef(null)
 const [title,src,number]=photos[selected]
 function step(delta){
  setSelected(i=>(i+photos.length+delta)%photos.length)
 }
 function keys(event){
  if(event.key==='ArrowRight')step(1)
  if(event.key==='ArrowLeft')step(-1)
 }
 const controls=<div className="ax-photo-caption">
  <span aria-live="polite">{number?'Anniversary ke-'+number:title} <b>AXCN Banten</b></span>
  {photos.length>1&&<><button aria-label="Foto sebelumnya" onClick={()=>step(-1)}>←</button>
  <button aria-label="Foto berikutnya" onClick={()=>step(1)}>→</button></>}
 </div>
 return <section className="ax-celebration" aria-label={number?'Anniversary AXCN Banten':'Foto utama AXCN Banten'} onKeyDown={keys}
  onTouchStart={e=>{touch.current=e.touches[0]}}
  onTouchEnd={e=>{
   const start=touch.current,end=e.changedTouches[0]
   if(!start||!end)return
   const dx=end.clientX-start.clientX
   if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(end.clientY-start.clientY))step(dx<0?1:-1)
   touch.current=null
  }}>
  <div className="ax-photo-layout">
   <button className="ax-feature" aria-label={'Perbesar foto '+title} onClick={()=>dialog.current.showModal()}>
    <img src={src} fetchPriority="high" alt={title+' AXCN Banten'}/>
    <span aria-hidden="true">↗</span>
   </button>
   <div className="ax-film">{photos.map(([name,url,n],i)=>
    <button key={i} aria-label={n?'Anniversary ke-'+n:name} aria-pressed={i===selected} onClick={()=>setSelected(i)}>
     <img alt="" src={url}/><span>{n?'0'+n:'★'}</span>
    </button>)}</div>
  </div>
  {controls}
  <dialog aria-label={number?"Foto anniversary":"Foto utama"} ref={dialog}>
   <button onClick={()=>dialog.current.close()}>Tutup ×</button>
   <img src={src} alt={title+' AXCN Banten'}/>
   {controls}
  </dialog>
 </section>
}

export default function PublicHome({album=online?published:(globalThis.AXCN_ALBUM||{})}) {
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
  const approved=online?[]:galleryItems(getMedia())
  const featured=approved.find(i=>i.featured)
  const anniversary=milestones.slice(1).map(([id,title],i)=>[title,album[id],i+1]).filter(([,url])=>url).reverse()
  if(featured)anniversary.unshift([featured.title,featured.src,null])
  const photos = archive.filter(([id])=>album[id]).map(([id,title,category])=>[title,album[id],category])
  const items = [...approved.map(i=>[i.title,i.src,i.album]),...photos,...identity.map(item=>[...item,'Identitas'])]
  const [year,setYear] = useState(0)
  const [id,caption] = milestones[year]
  return <div className="ax-site" id="komunitas">
    <div className="ax-width ax-line ax-top">
      <a href="#komunitas"><img src={banten} alt="AXCN Banten"/></a>
      <div role="navigation" aria-label="Situs publik">{['Komunitas','Sejarah','Galeri','Agenda'].map(link=>
        <a key={link} href={'#'+link.toLowerCase()}>{link}</a>)}</div>
      <a className="ax-action" href="#portal">Portal anggota ↗</a>
    </div>
    <div className={anniversary.length?"ax-cover ax-special":"ax-cover"}>
      {anniversary.length?<Anniversary photos={anniversary}/>:
      <img src={gold} alt="Emblem Banten dengan badak dan mercusuar"/>}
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
