import React,{useEffect,useState} from 'react'
import {trialEnd,trialOpen,trialRole,trialRoles} from './trial.js'
import './styles/trial.css'

function useTrial(){
 const [active,set]=useState(()=>trialOpen())
 useEffect(()=>{
  if(!active)return
  let deadline
  function check(){
   clearTimeout(deadline)
   if(!trialOpen())return set(false)
   deadline=setTimeout(check,Math.min(2147483647,trialEnd-Date.now()))
  }
  check()
  window.addEventListener('pageshow',check)
  return ()=>{clearTimeout(deadline);window.removeEventListener('pageshow',check)}
 },[active])
 return active
}

export function TrialLinks(){
 const active=useTrial()
 if(!active)return null
 return <section className="trial-links" aria-label="Uji tampilan">
  <h2>Coba tanpa sandi</h2>
  <p>Data contoh saja. Muat ulang untuk menghapus perubahan.</p>
  <div>{trialRoles.slice(0,3).map(([key,name])=>
   <a key={key} href={'/uji/#'+key}>{name}<span aria-hidden="true"> →</span></a>)}</div>
 </section>
}

export function TrialPortal({App}){
 const active=useTrial()
 const [activity,keep]=useState(null)
 const [role,choose]=useState(()=>trialRole(location.hash))
 useEffect(()=>{
  const change=()=>{choose(trialRole(location.hash));window.scrollTo(0,0)}
  window.addEventListener('hashchange',change)
  return ()=>window.removeEventListener('hashchange',change)
 },[])
 if(!active||!role)return <main className="app access"><div className="entry entry-body">
  <h1>{active?'Pilih peran uji':'Masa uji selesai'}</h1>
  {active&&<TrialLinks/>}<a className="trial-exit" href="/#portal">Kembali ke login online</a>
 </div></main>
 const exit=()=>location.replace('/#portal')
 return <>
  <div className="trial-bar"><div className="wrap">
   <strong>Mode uji · Data contoh</strong>
   <select aria-label="Ganti peran uji" value={role} onChange={e=>location.hash=e.target.value}>
    {trialRoles.map(([key,name])=><option key={key} value={key}>{name}</option>)}
   </select>
   <button onClick={exit}>Akhiri uji</button>
  </div></div>
  <App key={role} initialRole={role} logout={exit}
   initialPage={activity===null?'Beranda':'Acara'} initialFocus={activity??''}
   onNavigate={(page,id)=>keep(page==='Acara'?id:null)}/>
 </>
}
