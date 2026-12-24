import {preparePhoto} from './photo.js'
import React,{useEffect,useState} from 'react'
import {account,api,uploadPhoto} from './online.js'
import banten from './assets/banten.jpg'

export function OnlinePortal({App,initialPage}){
 const [session,setSession]=useState(null)
 const [busy,setBusy]=useState(true)
 const [error,setError]=useState('')
 useEffect(()=>{
  let current=true
  account().then(p=>{if(current)setSession(p)}).catch(e=>{
   if(current&&e.status!==401)setError(e.message)
  }).finally(()=>{if(current)setBusy(false)})
  return ()=>{current=false}
 },[])
 async function login(event){
  event.preventDefault()
  const fields=new FormData(event.currentTarget)
  setBusy(true)
  setError('')
  try{
   await api('login',{identifier:fields.get('identifier').trim(),password:fields.get('password')})
   setSession(await account())
  }catch(e){setError(e.message)}
  finally{setBusy(false)}
 }
 async function logout(){
  if(session.role!=='guest')await api('logout',{})
  setSession(null)
  setError('')
 }
 if(session)return <App initialRole={session.role} initialPage={initialPage} logout={logout} expire={()=>{setSession(null);setError('Sesi berakhir. Masuk kembali.')}}/>
 return <main className="app access"><div className="entry">
  <div className="entry-brand"><img src={banten} alt="AXCN Banten"/><a href="#komunitas">← Situs publik</a></div>
  <div className="entry-body">
   <strong className="entry-label">PORTAL ANGGOTA · UJI ONLINE</strong>
   <h1>Masuk ke AXCN</h1>
   <p>Gunakan akun uji dari pengurus. Jangan masukkan sandi pribadi. Jika nama sama, gunakan ID atau email. Perubahan tersimpan di server bersama.</p>
   <form onSubmit={login}>
    <label>Nama lengkap, ID atau email akun uji<input required name="identifier" autoComplete="username" autoCapitalize="none" placeholder="Nama, ID atau email"/></label>
    <label>Kata sandi uji<input name="password" required type="password" autoComplete="current-password"/></label>
    {error&&<p role="alert">{error}</p>}
    <button className="primary" disabled={busy}>{busy?'Memeriksa sesi…':'Masuk →'}</button>
   </form>
   <button className="link" disabled={busy} onClick={()=>setSession({role:'guest'})}>Lanjut sebagai pengunjung →</button>
  </div>
 </div></main>
}

export function PhotoUpload({expire}){
 const [busy,setBusy]=useState(false)
 const [url,setUrl]=useState('')
 const [summary,describe]=useState('')
 const [error,setError]=useState('')
 async function upload(event){
  event.preventDefault()
  const form=event.currentTarget
  setBusy(true);setError('');setUrl('');describe('Mengolah foto…')
  try{
   const original=form.elements.image.files[0]
   const photo=await preparePhoto(original)
   describe('Mengunggah foto…')
   setUrl(await uploadPhoto(photo))
   describe(Math.ceil(original.size/1024)+' KB → '+Math.ceil(photo.size/1024)+' KB · '+photo.type.split('/')[1].toUpperCase())
   form.reset()
  }catch(e){if(e.status===401)expire();else setError(e.message)}
  finally{setBusy(false)}
 }
 return <article><h2>Unggah foto uji</h2>
  <p>Gambar tersimpan di Cloudinary dan dapat dibuka melalui tautan. Gunakan gambar contoh tanpa data pribadi.</p>
  <form onSubmit={upload}><label>JPEG, PNG atau WebP hingga 16 MB. Hasil kompresi maksimal 4 MB.
   <input disabled={busy} required type="file" name="image" accept="image/jpeg,image/png,image/webp"/></label>
   <button className="primary" disabled={busy}>{busy?summary:'Unggah foto'}</button></form>
  {error&&<p role="alert">{error}</p>}
  {url&&<p role="status">Foto tersimpan. {summary} · <a href={url} target="_blank" rel="noreferrer">Buka foto</a></p>}
 </article>
}
