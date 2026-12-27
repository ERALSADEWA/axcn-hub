import React,{useEffect,useState} from 'react'
import {online} from './api.js'

let invitation=null
if(online&&typeof window!=='undefined'&&location.protocol==='https:'){
 if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>console.warn('Halaman offline belum tersedia.'))
 window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault()
  invitation=event
 })
 window.addEventListener('appinstalled',()=>{invitation=null})
}

export default function Install(){
 const [help,explain]=useState(false)
 const [installed,mark]=useState(false)
 useEffect(()=>{
  if(!online)return
  function done(){mark(true)}
  if(window.matchMedia('(display-mode: standalone)').matches||navigator.standalone)done()
  window.addEventListener('appinstalled',done)
  return ()=>window.removeEventListener('appinstalled',done)
 },[])
 if(!online||installed)return null
 async function install(){
  const pending=invitation
  if(!pending)return explain(!help)
  invitation=null
  try{
   await pending.prompt()
   await pending.userChoice
  }catch{explain(true)}
 }
 return <div className="install">
  <button className="link" onClick={install} aria-expanded={help}>Pasang AXCN di perangkat</button>
  {help&&<p role="status">Di Safari iPhone, buka Bagikan lalu pilih Tambah ke Layar Utama. Di Chrome, buka menu dan cari Pasang aplikasi atau Tambahkan ke layar utama. Portal perlu koneksi internet.</p>}
 </div>
}
