import React,{useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {request,readSetting,writeSetting} from './api.js'
import './styles/tokens.css'
import Navbar, {roles} from './Navbar.jsx'
import PostCard from './PostCard.jsx'
import Editor from './Editor.jsx'
import Directory from './Directory.jsx'
import Schedule from './Schedule.jsx'
import Events from './Events.jsx'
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
 <div className="notice"><a href="#komunitas" style={{color:"inherit"}}>← Situs publik</a> · Prototipe AXCN · Data simulasi · Gunakan nama fiktif</div>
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

import PublicHome from './PublicHome.jsx'
export {PublicHome}
function Site(){
 const [route,navigate]=useState(location.hash)
 useEffect(()=>{
  const change=()=>navigate(location.hash)
  window.addEventListener('hashchange',change)
  return ()=>window.removeEventListener('hashchange',change)
 },[])
 useEffect(()=>{
  const target=document.getElementById(route.slice(1))
  if(target)target.scrollIntoView()
  else window.scrollTo(0,0)
 },[route])
 return route==='#portal'||route==='#acara'
  ? <App key={route} initialPage={route==='#acara'?'Acara':'Beranda'}/>
  : <PublicHome/>
}
if(typeof document!=='undefined')createRoot(document.getElementById('root')).render(<Site/>)
