import Install from './Install.jsx'
import EventTools from './EventTools.jsx'
import {eventHash} from './eventLinks.js'
import {Brand} from './Brand.jsx'
import {getMedia,galleryItems} from './media.js'
import React, {useState, useRef, useEffect} from 'react'
import {areas, seed} from '../demo.js'
import {online,request} from './api.js'
import banten from './assets/banten.jpg'
import gold from './assets/gold.jpg'
import national from './assets/nusantara.jpg'
import './styles/public.css'

import {archive,milestones,albumURLs,siteURL} from './album.js'

// Pages menggunakan salinan publik di Vercel. Finder mandiri tidak memerlukan jaringan.
const isPages=globalThis.location?.hostname==='eralsadewa.github.io'
const published=online||import.meta.env.DEV?albumURLs():isPages?albumURLs(siteURL):globalThis.AXCN_ALBUM||{}
const identity = [
  ['Emblem regional Banten', gold],
  ['Logo AXCN Banten', banten],
  ['Avanza Xenia Community Nusantara', national]
]
const dateFormat = new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'short',year:'numeric'})

function useSwipe(step){
 const touch=useRef(null)
 return {
  onTouchStart(e){touch.current=e.touches.length===1?e.touches[0]:null},
  onTouchCancel(){touch.current=null},
  onTouchEnd(e){
   const start=touch.current,end=e.changedTouches[0]
   touch.current=null
   if(!start||!end)return
   const dx=end.clientX-start.clientX
   if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(end.clientY-start.clientY))step(dx<0?1:-1)
  }
 }
}

function Gallery({items}) {
  const groups=[...new Set(items.map(item=>item[2]))]
  const [category,filter] = useState('Semua')
  const [index,select] = useState(0)
  const dialog = useRef(null)
  const visible = items.filter(item=>category==='Semua'||item[2]===category)
  const [title,src] = visible[index]
  const step = delta=>select(i=>(i+delta+visible.length)%visible.length)
  const swipe=useSwipe(step)
  return <section className="ax-width ax-section" id="galeri">
    <small>02 / Galeri</small><h2>Dokumentasi AXCN</h2>
    <div className="ax-tabs" role="group" aria-label="Album kegiatan">{['Semua',...groups].map(c=>
      <button key={c} aria-pressed={category===c} onClick={()=>{filter(c);select(0)}}>{c}</button>)}</div>
    <div role="status" className="ax-count">{category} · {visible.length} foto</div>
    <div className="ax-grid">{visible.map(([name,url],i)=>
      <button key={i} onClick={()=>{select(i);dialog.current.showModal()}}>
        <img src={url} loading="lazy" decoding="async" alt=""/><span>{name} <b aria-hidden="true">↗</b></span>
      </button>)}</div>
    <dialog aria-label="Pratinjau galeri" {...swipe} ref={dialog} onKeyDown={e=>{
      if(e.key==='ArrowLeft')step(-1)
      if(e.key==='ArrowRight')step(1)
    }}>
      <button onClick={()=>dialog.current.close()}>Tutup ×</button>
      <img src={src} alt={title}/>
      <div className="ax-line">{visible.length>1&&<button aria-label="Sebelumnya" onClick={()=>step(-1)}>←</button>}
        <span aria-live="polite">{title} · {index+1}/{visible.length}</span>
        {visible.length>1&&<button aria-label="Berikutnya" onClick={()=>step(1)}>→</button>}</div>
    </dialog>
  </section>
}

function Anniversary({photos}){
 const [selected,setSelected]=useState(0)
 const dialog=useRef(null)
 const swipe=useSwipe(step)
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
  {...swipe}>
  <div className="ax-photo-layout">
   <button className="ax-feature" aria-label={'Perbesar foto '+title} onClick={()=>dialog.current.showModal()}>
    <img src={src} fetchPriority="high" alt={title+' AXCN Banten'}/>
    <span aria-hidden="true">Perbesar ↗</span>
   </button>
   {photos.length>1&&<div className="ax-film">{photos.map(([name,url,n],i)=>
    <button key={i} aria-label={n?'Anniversary ke-'+n:name} aria-pressed={i===selected} onClick={()=>setSelected(i)}>
     <img alt="" fetchPriority="low" decoding="async" src={url}/><span>{n?'0'+n:'★'}</span>
    </button>)}</div>}
  </div>
  {controls}
  <dialog aria-label={number?"Foto anniversary":"Foto utama"} ref={dialog}>
   <button onClick={()=>dialog.current.close()}>Tutup ×</button>
   <img src={src} alt={title+' AXCN Banten'}/>
   {controls}
  </dialog>
 </section>
}

export default function PublicHome({album:source=published,selectedEvent=''}) {
  const [missing,hide]=useState([])
  const album=Object.fromEntries(Object.entries(source).filter(([,url])=>!missing.includes(url)))
  function imageError(e){
    const url=e.target.getAttribute('src')
    if(Object.values(album).includes(url))hide(previous=>previous.includes(url)?previous:[...previous,url])
  }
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
  const selected=events?.find(e=>e.id===selectedEvent)
  const approved=online?[]:galleryItems(getMedia())
  const featured=approved.find(i=>i.featured)
  const anniversary=milestones.slice(1).map(([id,title],i)=>[title,album[id],i+1]).filter(([,url])=>url).reverse()
  if(featured)anniversary.unshift([featured.title,featured.src,null])
  const photos = archive.filter(([id])=>album[id]).map(([id,title,category])=>[title,album[id],category])
  const items = [...approved.map(i=>[i.title,i.src,i.album]),...photos,...identity.map(item=>[...item,'Identitas'])]
  const history=milestones.filter(([id])=>album[id])
  const [year,setYear] = useState(28)
  const [id,caption] = history.find(([id])=>id===year)||history[0]||[]
  const historyDialog=useRef(null)
  const version=missing.length
  return <div className="ax-site" id="komunitas" onErrorCapture={imageError}>
    <header className="ax-width ax-line ax-top">
      <a href="#komunitas"><Brand/></a>
      <div role="navigation" aria-label="Situs publik">{['Komunitas','Sejarah','Galeri','Agenda'].map(link=>
        <a key={link} href={'#'+link.toLowerCase()}>{link}</a>)}</div>
      <a className="ax-action" href="#portal">Portal anggota</a>
    </header>
    <div className={anniversary.length?"ax-cover ax-special":"ax-cover"}>
      {anniversary.length?<Anniversary key={version} photos={anniversary}/>:
      <img src={gold} alt="Emblem Banten dengan badak dan mercusuar"/>}
      <div className="ax-width">
        <small>Avanza Xenia Community Nusantara</small>
        <h1>Komunitas AXCN Banten</h1>
        <p>Anggota dari Kota Tangerang, Tangkab, dan Serci bertemu lewat kopdar, kopi santai, dan touring bersama keluarga.</p>
        <div className="ax-links">
          <a className="ax-action" href="#galeri">Jelajahi galeri</a>
          {!anniversary.length&&!online&&!isPages?<a href={siteURL}>Foto asli di Vercel ↗</a>:<a href="#agenda">Lihat agenda</a>}
        </div>
      </div>
    </div>
    <div className="ax-areas"><div className="ax-width">{areas.map(area=><strong key={area}>{area}</strong>)}</div></div>
    <section className="ax-width ax-section ax-history" id="sejarah">
      <div><small>01 / Sejarah</small><h2>Jejak regional Banten</h2>
        <p>Dari deklarasi hingga ulang tahun keempat, inilah perjalanan AXCN Banten dalam foto bersama para anggota.</p>
        {history.map(([key,name])=><button key={key} aria-pressed={id===key} onClick={()=>setYear(key)}>
          <b>0{milestones.findIndex(([n])=>n===key)+1}</b>{name}<span aria-hidden="true">→</span></button>)}
        {!history.length&&<><ol>{milestones.map(([key,name])=><li key={key}>{name}</li>)}</ol>
          {online||isPages?<button onClick={()=>hide([])}>Muat ulang foto</button>:<a className="ax-action" href={siteURL+'/#sejarah'}>Lihat foto di situs AXCN ↗</a>}</>}
      </div>
      {id?<figure>
        <button className="ax-enlarge" aria-label={'Perbesar '+caption} onClick={()=>historyDialog.current.showModal()}>
          <img src={album[id]} alt={caption} loading="lazy"/><span aria-hidden="true">Perbesar ↗</span>
        </button>
        <figcaption aria-live="polite">{caption}</figcaption>
        <dialog ref={historyDialog} aria-label="Foto sejarah">
          <button onClick={()=>historyDialog.current.close()}>Tutup ×</button>
          <img src={album[id]} alt={caption}/><figcaption>{caption}</figcaption>
        </dialog>
      </figure>:<figure><img src={banten} alt="Logo AXCN Banten"/><figcaption>Identitas regional Banten</figcaption></figure>}
    </section>
    <Gallery key={version} items={items}/>
    <section className="ax-width ax-section" id="agenda">
      <small>03 / Agenda simulasi</small><h2>Bertemu di Banten</h2>
      <p>Kopdar regional wajib untuk anggota. Kopsan bersifat opsional. Jadwal di bawah ini hanya untuk mencoba portal.</p>
      {selected&&<div className="shared-event" key={selected.id}>
       <small>Acara pilihan · Simulasi</small>
       <h3>{selected.name}</h3>
       <p>{dateFormat.format(new Date(selected.date+'T12:00:00'))} · {selected.time} WIB · {selected.place}</p>
       <a className="ax-action" href={eventHash(selected.id,true)}>Buka di portal ↗</a>
       <EventTools event={selected}/>
      </div>}
      {selectedEvent&&events&&!selected&&<p role="status">Acara yang dituju tidak tersedia. Pilih agenda lainnya.</p>}
      {failed?<p>Agenda belum tersedia. <button onClick={()=>setRetry(n=>n+1)}>Coba lagi</button></p>
       :!events?<p>Memuat agenda…</p>:events.length===0?<p>Belum ada agenda.</p>:events.map(event=><a className="ax-event" key={event.id} href={eventHash(event.id,true)}>
        <time dateTime={event.date}>{dateFormat.format(new Date(event.date+'T12:00:00'))}</time>
        <strong>{event.name}</strong><span>{event.place} · {event.time} WIB</span><b>↗</b>
      </a>)}
    </section>
    {online&&<div className="ax-width"><Install/></div>}
    <footer className="ax-width ax-line"><strong>AXCN Banten · Prototipe</strong><a href="#komunitas">Ke atas ↑</a></footer>
  </div>
}
