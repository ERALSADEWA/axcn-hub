import React,{useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {OnlinePortal,PhotoUpload,PasswordPanel} from './OnlinePortal.jsx'
import {online,request,readSetting,writeSetting} from './api.js'
import './styles/tokens.css'
import {Login,Profile} from './Access.jsx'
import Navbar from './Navbar.jsx'
import Media from './Media.jsx'
import {readRoute} from './eventLinks.js'
import {refreshPaths} from './portal.js'
import Dashboard from './Dashboard.jsx'
import Directory from './Directory.jsx'
import Events from './Events.jsx'
export function App({logout,expire,initialRole='member',initialPage='Beranda',initialFocus='',initialData=null,initialDark}){
 const role=initialRole
 const [page,setPage]=useState(initialPage),[focus,setFocus]=useState(initialFocus)
 const [dark,theme]=useState(()=>initialDark??(readSetting('theme')==='dark'))
 const [data,setData]=useState(initialData),[error,fail]=useState(''),[busy,wait]=useState(false),[retry,reload]=useState(0)
 const go=(p,id='')=>{setPage(p);setFocus(id);window.scrollTo(0,0)}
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
   await request(role,path,body)
   try{
    const keys=refreshPaths(path).filter(k=>k!=='accounts'||(!online&&role==='admin'))
    const patch=await Promise.all(keys.map(async key=>[key,await request(role,key)]))
    setData(previous=>({...previous,...Object.fromEntries(patch)}))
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
 return <div className={dark?'app dark':'app'}><div inert={busy?true:undefined}><Navbar {...{page,go,role,dark}} logout={exit} toggle={()=>{theme(!dark);writeSetting('theme',dark?'light':'dark')}}/>
 <main className="wrap" key={role+page} aria-busy={busy}>
 <div className="notice"><a href="#komunitas">← Situs publik</a> · {online?'Uji online · Data bersama · Keluar sebelum meninggalkan perangkat':'Prototipe AXCN · Data simulasi · Gunakan nama fiktif'}</div>
 {error&&<div role="alert">{error} <button onClick={()=>{fail('');reload(retry+1)}}>Muat ulang data</button></div>}
 {!data?!error&&<p role="status">Memuat data…</p>:page==='Beranda'?<Dashboard {...ctx} logout={exit} data={data} go={go}/>: page==='Media'&&!online&&ctx.me?<Media {...ctx}/>:page==='Anggota'?<Directory expire={expire} initialManage={focus==='accounts'} {...ctx} members={data.members} accounts={data.accounts}/>:page==='Acara'?<Events {...ctx} logout={exit} events={data.events} focus={focus}/>:<>
 <h1>Profil</h1><Profile {...ctx} events={data.events} go={go} logout={exit}/>{online&&ctx.me&&<div className="member-profile"><PasswordPanel expire={expire}/><PhotoUpload expire={expire}/></div>}</>}
 </main></div>{busy&&<div role="status" className="saving">Menyimpan…</div>}</div>
}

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
 const initial={initialPage:events?'Acara':'Beranda',initialFocus:id}
 if(!portal)return <PublicHome selectedEvent={id}/>
 if(online)return <OnlinePortal key={route} App={App} {...initial}/>
 if(session===null)return <Login enter={enter}/>
 return <App logout={()=>enter(null)} initialRole={session} key={route} {...initial}/>
}
if(typeof document!=='undefined')createRoot(document.getElementById('root')).render(<Site/>)
