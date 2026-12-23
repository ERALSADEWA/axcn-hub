import React,{useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {request,readSetting,writeSetting} from './api.js'
import './styles/tokens.css'
import {Login,Profile} from './Access.jsx'
import Navbar from './Navbar.jsx'
import Dashboard from './Dashboard.jsx'
import Directory from './Directory.jsx'
import Events from './Events.jsx'
export function App({logout,initialRole='member',initialPage='Beranda',initialData=null,initialDark}){
 const role=initialRole
 const [page,setPage]=useState(initialPage),[focus,setFocus]=useState('')
 const [dark,theme]=useState(()=>initialDark??(readSetting('theme')==='dark'))
 const [data,setData]=useState(initialData),[error,fail]=useState(''),[busy,wait]=useState(false),[retry,reload]=useState(0)
 const go=(p,id='')=>{setPage(p);setFocus(id);window.scrollTo(0,0)}
 async function load(){
  const [members,posts,events,profile]=await Promise.all(['members','posts','events','profile'].map(p=>request(role,p)))
  return {members,posts,events,profile,accounts:role==='admin'?await request(role,'accounts'):null}
 }
 useEffect(()=>{let current=true;fail('');load().then(d=>current&&setData(d)).catch(e=>current&&fail(e.message));return()=>{current=false}},[role,retry])
 async function save(path,body){
  if(role==='guest'){fail('Masuk sebagai anggota untuk berinteraksi.');return false}
  if(busy)return false
  wait(true);fail('')
  try{await request(role,path,body);setData(await load());return true}
  catch(e){fail(e.message);return false}finally{wait(false)}
 }
 const ctx={role:data?.profile?.korwil?'korwil':role,save,guest:role==='guest',me:data?.profile}
 return <div className={dark?'app dark':'app'}><div inert={busy?true:undefined}><Navbar {...{page,go,role,dark}} logout={logout} toggle={()=>{theme(!dark);writeSetting('theme',dark?'light':'dark')}}/>
 <main className="wrap" key={role+page} aria-busy={busy}>
 <div className="notice"><a href="#komunitas" style={{color:"inherit"}}>← Situs publik</a> · Prototipe AXCN · Data simulasi · Gunakan nama fiktif</div>
 {error&&<div role="alert">{error} <button onClick={()=>{fail('');reload(retry+1)}}>Coba lagi</button></div>}
 {!data?!error&&<p role="status">Memuat data…</p>:page==='Beranda'?<Dashboard {...ctx} data={data} go={go}/>: page==='Anggota'?<Directory initialManage={focus==='accounts'} {...ctx} members={data.members} accounts={data.accounts}/>:page==='Acara'?<Events {...ctx} events={data.events} focus={focus}/>:<>
 <h1>Profil</h1><Profile {...ctx} events={data.events} go={go} logout={logout}/></>}
 </main></div>{busy&&<div role="status" className="saving">Menyimpan…</div>}</div>
}

import PublicHome from './PublicHome.jsx'
export {PublicHome}
function Site(){
 const [session,enter]=useState(null)
 const [route,navigate]=useState(location.hash)
 useEffect(()=>{
  const change=()=>{
   if(!['#portal','#acara'].includes(location.hash))enter(null)
   navigate(location.hash)
  }
  window.addEventListener('hashchange',change)
  return ()=>window.removeEventListener('hashchange',change)
 },[])
 useEffect(()=>{
  const target=document.getElementById(route.slice(1))
  if(target)target.scrollIntoView()
  else window.scrollTo(0,0)
 },[route,session])
 return route==='#portal'||route==='#acara'
  ? session===null ? <Login enter={enter}/> : <App logout={()=>enter(null)} initialRole={session} key={route} initialPage={route==='#acara'?'Acara':'Beranda'}/>
  : <PublicHome/>
}
if(typeof document!=='undefined')createRoot(document.getElementById('root')).render(<Site/>)
