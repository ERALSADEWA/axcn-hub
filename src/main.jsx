import React,{useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {OnlinePortal,PasswordPanel} from './OnlinePortal.jsx'
import {trial,online,request,readSetting,writeSetting} from './api.js'
import './styles/tokens.css'
import './styles/sprint5.css'
import {Login,Profile} from './Access.jsx'
import GoogleMedia from './GoogleMedia.jsx'
import VideoPreview from './VideoPreview.jsx'
import Install from './Install.jsx'
import Navbar from './Navbar.jsx'
import Media from './Media.jsx'
import {readRoute} from './eventLinks.js'
import {refreshPaths} from './portal.js'
import Dashboard from './Dashboard.jsx'
import Directory from './Directory.jsx'
import Events from './Events.jsx'
import './styles/comfort.css'
export function App({logout,expire,initialRole='member',initialPage='Beranda',initialFocus='',initialData=null,initialDark,onNavigate}){
 const role=initialRole
 const [page,setPage]=useState(initialPage),[focus,setFocus]=useState(initialFocus)
 const [dark,theme]=useState(()=>initialDark??(readSetting('theme')==='dark'))
 const [data,setData]=useState(initialData),[error,fail]=useState(''),[busy,wait]=useState(false),[retry,reload]=useState(0)
 const [large,enlarge]=useState(()=>readSetting('large')==='yes')
 const [notice,tell]=useState('')
 useEffect(()=>{
  if(error)document.querySelector('#portal-content > [role=alert]')?.scrollIntoView({block:'center'})
 },[error])
 useEffect(()=>{
  if(!notice)return
  const timer=setTimeout(()=>tell(''),4000)
  return ()=>clearTimeout(timer)
 },[notice])
 const go=(p,id='')=>{
  onNavigate?.(p,id)
  setPage(p);setFocus(id)
  window.scrollTo(0,0)
  requestAnimationFrame(()=>document.getElementById('portal-content')?.focus({preventScroll:true}))
 }
 async function load(){
  const [members,posts,events,profile]=await Promise.all(['members','posts','events','profile'].map(p=>request(role,p)))
  return {members,posts,events,profile,accounts:!online&&role==='admin'?await request(role,'accounts'):null}
 }
 useEffect(()=>{let current=true;fail('');load().then(d=>current&&setData(d)).catch(e=>current&&(online&&e.status===401?expire():fail(e.message)));return()=>{current=false}},[role,retry])
 async function save(path,body){
  if(role==='guest'){fail('Masuk sebagai anggota untuk berinteraksi.');return false}
  if(busy)return false
  wait(true);fail('')
  try{
   const result=await request(role,path,body)
   try{
    const keys=refreshPaths(path).filter(k=>k!=='accounts'||(!online&&role==='admin'))
    const patch=await Promise.all(keys.map(async key=>[key,await request(role,key)]))
    setData(previous=>({...previous,...Object.fromEntries(patch)}))
    if(path==='events'){
     if(body.action==='create')go('Acara',result.id)
     if(body.action==='edit')go('Acara',body.id)
     tell(({leave:'Pendaftaran dibatalkan',edit:'Kegiatan diperbarui',correct:'Kehadiran diperbarui',cancel:'Kegiatan dibatalkan',create:'Kegiatan diterbitkan',attend:'Kehadiran tercatat',open:'Absensi dibuka',close:'Absensi ditutup'})[body.action])
    }else if(path==='registrations'){
     const joined=Object.fromEntries(patch).events.find(e=>e.id===body.id)
     tell(joined?.waiting?'Daftar tunggu nomor '+joined.waiting:'Pendaftaran tersimpan')
    }else tell(({members:'Anggota ditambahkan',posts:'Kabar diterbitkan',accounts:'Akun dibuat','member-reviews':'Tinjauan demo tersimpan'})[path]||'')
   }catch(err){
    if(online&&err.status===401)expire()
    else fail('Sudah tersimpan. Muat ulang data untuk melihat perubahan.')
   }
   return true
  }catch(e){if(online&&e.status===401)expire();else fail(e.message);return false}
  finally{wait(false)}
 }
 async function exit(){
  wait(true)
  try{await logout()}catch{fail('Gagal keluar. Periksa koneksi dan coba keluar kembali.')}finally{wait(false)}
 }
 const ctx={role:online&&data?.profile?data.profile.role:data?.profile?.korwil?'korwil':role,save,guest:role==='guest',me:data?.profile}
 return <div data-large={large} className={dark?'app dark':'app'}><div inert={busy?true:undefined}><a className="skip" href="#portal-content" onClick={e=>{e.preventDefault();document.getElementById('portal-content')?.focus()}}>Lewati navigasi</a><Navbar {...{page,go,role,dark}} logout={exit} toggle={()=>{theme(!dark);writeSetting('theme',dark?'light':'dark')}}/>
 <main className="wrap" id="portal-content" tabIndex={-1} key={role+page+focus} aria-busy={busy}>
 <div className="notice"><a href={trial?"/#komunitas":"#komunitas"}>← Situs publik</a><button className="text-size" aria-pressed={large} onClick={()=>{enlarge(!large);writeSetting('large',large?'no':'yes')}}>{large?'Ukuran biasa':'Perbesar tulisan'}</button><span>{online?'Uji online · Data bersama · Keluar sebelum meninggalkan perangkat':'Prototipe AXCN · Data simulasi · Gunakan nama fiktif'}</span></div>
 {error&&<div role="alert">{error} <button onClick={()=>{fail('');reload(retry+1)}}>Muat ulang data</button></div>}
 {!data?!error&&<div className="skeleton" role="status">Memuat data…<div/><div/><div/></div>:page==='Beranda'?<Dashboard {...ctx} logout={exit} data={data} go={go}/>: page==='Media'&&!online&&ctx.me?<Media {...ctx}/>:page==='Anggota'?<Directory expire={expire} initialManage={focus==='accounts'} initialArea={focus.startsWith('area:')?focus.slice(5):''} startAdd={focus==='new-member'} {...ctx} members={data.members} accounts={data.accounts}/>:page==='Acara'?<Events {...ctx} roster={id=>request(role,'events',{action:'roster',id})} refresh={()=>reload(n=>n+1)} logout={exit} events={data.events} focus={focus}/>:<>
 <h1>Profil</h1><Install/><Profile {...ctx} events={data.events} go={go} logout={exit}/>{online&&ctx.me&&<div className="member-profile">{['admin','korwil'].includes(ctx.role)&&<GoogleMedia expire={expire}/>}<PasswordPanel expire={expire}/><VideoPreview/></div>}</>}
 </main></div>{notice&&!busy&&!error&&<div role="status" className="toast">{notice}<button onClick={()=>tell('')} aria-label="Tutup pemberitahuan">×</button></div>}{busy&&<div role="status" className="saving">Menyimpan…</div>}</div>
}

import {TrialPortal} from './TrialAccess.jsx'
import PublicHome from './PublicHome.jsx'
export {PublicHome}
function Site(){
 const [session,enter]=useState(null)
 const [route,navigate]=useState(location.hash)
 useEffect(()=>{
  const change=()=>{
   if(!readRoute(location.hash).portal)enter(null)
   navigate(location.hash)
  }
  window.addEventListener('hashchange',change)
  return ()=>window.removeEventListener('hashchange',change)
 },[])
 useEffect(()=>{
  const target=document.getElementById(route.startsWith('#agenda/')?'agenda':route.slice(1))
  if(target)target.scrollIntoView()
  else window.scrollTo(0,0)
 },[route,session])
 const {portal,events,id}=readRoute(route)
 const googleReturn=online&&new URLSearchParams(location.search).has('googleMedia')
 const initial={initialPage:events?'Acara':googleReturn?'Profil':'Beranda',initialFocus:id}
 if(!portal)return <PublicHome selectedEvent={id}/>
 if(online)return <OnlinePortal key={route} App={App} {...initial}/>
 if(session===null)return <Login enter={enter}/>
 return <App logout={()=>enter(null)} initialRole={session} key={route} {...initial}/>
}
if(typeof document!=='undefined')createRoot(document.getElementById('root')).render(trial?<TrialPortal App={App}/>:<Site/>)
