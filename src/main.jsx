import React,{useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {areas} from '../demo.js'
import {request,readSetting,writeSetting} from './api.js'
import './styles/tokens.css'

const roles={member:'Member',guest:'Pengunjung',korwil:'Korwil Kota Tangerang',admin:'Super Admin'}
const pages=['Beranda','Anggota','Acara','Profil']
const icons={
 Beranda:'M3 10L12 3L21 10V21H15V14H9V21H3Z',
 Anggota:'M15 21V18Q15 14 8.5 14T2 18V21M12 7A3.5 3.5 0 1 1 5 7A3.5 3.5 0 1 1 12 7M16 4Q22 7 16 10M17 14Q22 15 22 20',
 Acara:'M3 6H21V21H3ZM7 3V8M17 3V8M3 11H21M7 15H9M14 15H16',
 Profil:'M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7M4 21V19C4 12 20 12 20 19V21Z',
 suka:'M12 21L3 12C-2 4 7 0 12 7C17 0 26 4 21 12Z',
 komentar:'M21 11A9 8 0 1 1 4 15L3 21L9 19M21 11A9 8 0 0 0 3 11',
 gelap:'M20 15A9 9 0 0 1 9 3A9 9 0 1 0 20 15Z',
 terang:'M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12M12 1V4M12 20V23M1 12H4M20 12H23M4 4L6 6M18 18L20 20M20 4L18 6M6 18L4 20'
}
function Icon({name}){return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" fill="none"><path d={icons[name]}/></svg>}
function Avatar({name}){return <span className="avatar" aria-hidden="true">{name.split(' ').slice(0,2).map(w=>w[0]).join('')}</span>}
function Navbar({page,go,role,switchRole,dark,toggle}){
 return <header><div className="wrap bar"><button className="brand" onClick={()=>go('Beranda')}>AXCN <small>BANTEN</small></button>
 <nav>{pages.map(p=><button key={p} aria-current={page===p?'page':undefined} onClick={()=>go(p)}><Icon name={p}/>{p}</button>)}</nav>
 <button className="theme" onClick={toggle} aria-label={dark?'Tema terang':'Tema gelap'}><Icon name={dark?'terang':'gelap'}/></button>
 <label className="role">Demo<select aria-label="Peran demo" value={role} onChange={e=>switchRole(e.target.value)}>{Object.entries(roles).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label></div></header>
}
function PostCard({post:p,save,guest}){
 const [open,setOpen]=useState(false)
 return <article><div className="row"><Avatar name={p.author}/><strong>{p.author}</strong><small className="tag">{p.tag}</small></div>
 <h3>{p.title}</h3><p>{p.body}</p>
 <div className="actions"><button aria-pressed={p.liked} onClick={()=>save('likes',{id:p.id,like:!p.liked})}><Icon name="suka"/>{p.count} Suka</button>
 <button aria-expanded={open} onClick={()=>setOpen(!open)}><Icon name="komentar"/>{p.comments.length} Komentar</button></div>
 {open&&<section>{p.comments.map((c,i)=><p key={i}><b>{c.name}</b> {c.text}</p>)}
 {guest?<p>Pilih Member di menu Demo untuk berkomentar.</p>:<form className="row" onSubmit={async e=>{e.preventDefault();const f=e.currentTarget;if(await save('comments',{id:p.id,text:f.elements.text.value}))f.reset()}}><input name="text" aria-label="Komentar" placeholder="Tulis komentar" maxLength="300" required/><button className="primary">Kirim</button></form>}</section>}
 </article>
}
function Editor({member,role,save}){
 const [open,setOpen]=useState(false)
 if(!['admin','korwil'].includes(role))return null
 return <><button className="link" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?'Batal':member?'+ Tambah anggota':'+ Tulis kabar'}</button>
 {open&&<form className="panel editor" onSubmit={async e=>{e.preventDefault();if(await save(member?'members':'posts',Object.fromEntries(new FormData(e.currentTarget))))setOpen(false)}}>
 {member?<><label>Nama contoh<input name="name" required maxLength="80"/></label><label>Wilayah<select name="area">{(role==='admin'?areas:areas.slice(0,1)).map(a=><option key={a}>{a}</option>)}</select></label><label>Mobil<select name="car"><option>Avanza</option><option>Xenia</option></select></label></>:<><label>Judul<input name="title" required maxLength="80"/></label><label>Isi pengumuman<textarea name="body" required maxLength="800"/></label></>}
 <button className="primary">{member?'Simpan anggota':'Terbitkan'}</button></form>}</>
}
function Directory({members,...ctx}){
 const [q,query]=useState(''),[area,region]=useState(''),[car,vehicle]=useState('')
 const shown=members.filter(m=>m.name.toLowerCase().includes(q.toLowerCase().trim())&&(!area||m.area===area)&&(!car||car===m.car))
 return <><h1>Anggota</h1><Editor member {...ctx}/><div className="filters"><input type="search" aria-label="Cari nama" placeholder="Cari nama anggota" value={q} onChange={e=>query(e.target.value)}/>
 <select aria-label="Wilayah" value={area} onChange={e=>region(e.target.value)}><option value="">Semua wilayah</option>{areas.map(a=><option key={a}>{a}</option>)}</select><select aria-label="Mobil" value={car} onChange={e=>vehicle(e.target.value)}><option value="">Semua mobil</option><option>Avanza</option><option>Xenia</option></select></div>
 <div className="panel">{shown.map((m,i)=><div className="person row" key={i}><Avatar name={m.name}/><div><b>{m.name}</b><small>{m.area}</small></div><span>{m.car}</span></div>)}
 {!shown.length&&<p role="status">Anggota tidak ditemukan. <button className="link" onClick={()=>{query('');region('');vehicle('')}}>Hapus filter</button></p>}</div></>
}
function DateBlock({event}){
 const d=new Date(event.date+'T12:00:00')
 return <time dateTime={event.date}>{d.getDate()}<small>{d.toLocaleString('id-ID',{month:'short'})}</small></time>
}
function Schedule({events,go}){
 return <aside className="panel"><div className="row title"><h2>Agenda</h2><button className="link" onClick={()=>go('Acara')}>Lihat semua</button></div>
 {events.map(e=><button className="event row" key={e.id} onClick={()=>go('Acara',e.id)}><DateBlock event={e}/><span>{e.name}<small>{e.place} · {e.time} WIB</small>{e.registered&&<small>Sudah terdaftar</small>}</span></button>)}</aside>
}
function Events({events,focus,role,save,me}){
 return <><h1>Acara</h1>{[...events].sort((a,b)=>Number(b.id===focus)-Number(a.id===focus)).map(e=><article key={e.id}><div className="row"><DateBlock event={e}/><div><h2>{e.name}</h2><small>{e.place} · {e.time} WIB · Gratis</small></div></div>
 <p>{e.required?'Wajib untuk semua anggota. Kehadiran dicatat di lokasi.':'Keikutsertaan sukarela.'}</p>
 {e.registered?<strong role="status">{e.required?'Kehadiran sudah dikonfirmasi':'Sudah terdaftar'}</strong>:!me?<p>Pilih Member di menu Demo untuk mendaftar.</p>:<form onSubmit={ev=>{ev.preventDefault();save('registrations',{id:e.id,...Object.fromEntries(new FormData(ev.currentTarget))})}}>
 <p>Data untuk panitia · {me.name}{e.extra?' · '+me.car:''}</p>
 {e.extra&&<label>Jumlah penumpang selain pengemudi<input type="number" name="passengers" min="0" max="6" required/></label>}
 <button className="primary">{e.required?'Konfirmasi hadir':'Daftar'}</button></form>}</article>)}</>
}
export function App({initialRole='member',initialPage='Beranda',initialData=null,initialDark}){
 const [role,setRole]=useState(initialRole),[page,setPage]=useState(initialPage),[focus,setFocus]=useState('')
 const [dark,theme]=useState(()=>initialDark??(readSetting('theme')==='dark'))
 const [data,setData]=useState(initialData),[error,fail]=useState(''),[busy,wait]=useState(false),[retry,reload]=useState(0)
 const go=(p,id='')=>{setPage(p);setFocus(id);window.scrollTo(0,0)}
 async function load(){
  const [members,posts,events,profile]=await Promise.all(['members','posts','events','profile'].map(p=>request(role,p)))
  return {members,posts,events,profile}
 }
 useEffect(()=>{let current=true;fail('');load().then(d=>current&&setData(d)).catch(e=>current&&fail(e.message));return()=>{current=false}},[role,retry])
 async function save(path,body){
  if(role==='guest'){fail('Pilih Member di menu Demo untuk berinteraksi.');return false}
  if(busy)return false
  wait(true);fail('')
  try{await request(role,path,body);setData(await load());return true}
  catch(e){fail(e.message);return false}finally{wait(false)}
 }
 const ctx={role,save,guest:role==='guest',me:data?.profile}
 const hero=data?.events[0]
 return <div className={dark?'app dark':'app'}><div inert={busy?true:undefined}><Navbar {...{page,go,role,dark}} switchRole={r=>{setData(null);setRole(r)}} toggle={()=>{theme(!dark);writeSetting('theme',dark?'light':'dark')}}/>
 <main className="wrap" key={role+page} aria-busy={busy}>
 <div className="notice">Prototipe AXCN · Data simulasi · Gunakan nama fiktif</div>
 {error&&<div role="alert">{error} <button onClick={()=>{fail('');reload(retry+1)}}>Coba lagi</button></div>}
 {!data?!error&&<p role="status">Memuat data…</p>:page==='Beranda'?<>
 <section className="hero"><div><strong>{hero.required?'WAJIB UNTUK ANGGOTA':'AGENDA REGIONAL'}</strong>
 <h1>{hero.name}</h1>
 <p>{new Date(hero.date+'T12:00:00').toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}<br/>{hero.place} · {hero.time} WIB</p>
 {hero.registered?<p role="status">Sudah konfirmasi · Absensi di lokasi</p>:ctx.me&&hero.required&&!hero.extra&&<>
 <p>Nama untuk panitia · {ctx.me.name}</p>
 <button className="primary" onClick={()=>save('registrations',{id:hero.id})}>Konfirmasi hadir</button></>}
 <button className="details" onClick={()=>go('Acara',hero.id)}>Detail acara</button></div></section>
 <div className="columns"><section><h2>Kabar komunitas</h2><Editor {...ctx}/>{data.posts.map(p=><PostCard key={p.id} post={p} {...ctx}/>)}
 {!data.posts.length&&<p>Belum ada kabar. <button onClick={()=>go('Acara')}>Lihat acara</button></p>}</section><Schedule events={data.events} go={go}/></div></>:page==='Anggota'?<Directory {...ctx} members={data.members}/>:page==='Acara'?<Events {...ctx} events={data.events} focus={focus}/>:<>
 <h1>Profil</h1><article>{ctx.me?<><h2>{ctx.me.name}</h2><p>{roles[role]} · {ctx.me.area}</p><h3>Garasi</h3><p>{ctx.me.car}</p><h3>Acara saya</h3>{data.events.filter(e=>e.registered).map(e=><p key={e.id}>{e.name}</p>)}<button className="link" onClick={()=>go('Acara')}>Lihat agenda</button></>:<p>Pilih akun di menu Demo untuk melihat profil.</p>}</article></>}
 </main></div>{busy&&<div role="status" className="saving">Menyimpan…</div>}</div>
}
if(typeof document!=='undefined')createRoot(document.getElementById('root')).render(<App/>)
