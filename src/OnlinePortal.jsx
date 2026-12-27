import {preparePhoto} from './photo.js'
import React,{useEffect,useState} from 'react'
import {account,api,uploadPhoto,changePassword} from './online.js'
import {ArchiveCover,EntryHeader} from './Brand.jsx'

export function OnlinePortal({App,initialPage,initialFocus}){
 const [visible,reveal]=useState(false)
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
  if(busy)return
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
  reveal(false)
  setError('')
 }
 if(session)return <App initialRole={session.role} initialPage={initialPage} initialFocus={initialFocus} logout={logout} expire={()=>{reveal(false);setSession(null);setError('Sesi berakhir. Masuk kembali.')}}/>
 return <main className="app access"><EntryHeader/><div className="entry">
   <ArchiveCover/>
  <div className="entry-body">
   <strong className="entry-label">PORTAL ANGGOTA · UJI ONLINE</strong>
   <h1>Masuk ke AXCN</h1>
   <p>Gunakan akun uji dari pengurus. Jangan masukkan sandi pribadi. Jika nama sama, gunakan ID atau email. Perubahan tersimpan di server bersama.</p>
   <form onSubmit={login}>
    <label>Nama lengkap, ID atau email akun uji<input required name="identifier" autoComplete="username" autoCapitalize="none" placeholder="Nama, ID atau email"/></label>
    <label htmlFor="pass-login">Kata sandi uji</label>
    <div className="password-input"><input id="pass-login" name="password" required type={visible?'text':'password'} autoComplete="current-password"/>
    <button type="button" onClick={()=>reveal(!visible)}>{visible?'Sembunyikan':'Lihat'}</button></div>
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

export function PasswordPanel({expire}){
 const [busy,wait]=useState(false)
 const [error,fail]=useState('')
 const [done,finish]=useState(false)
 async function submit(e){
  e.preventDefault()
  if(busy)return
  const form=e.currentTarget
  wait(true);finish(false);fail('')
  try{
   await changePassword(new FormData(form))
   form.reset()
   finish(true)
  }catch(err){
   // A wrong current password and a lost session both return 401.
   if(err.status===401){
    try{await account()}catch(check){if(check.status===401)return expire()}
   }
   fail(err.message)
  }finally{wait(false)}
 }
 return <article><h2>Ganti sandi</h2>
  <p>Perangkat lain akan keluar. Kamu tetap masuk di sini.</p>
  <form onSubmit={submit} aria-busy={busy}>
   <label>Sandi saat ini<input name="currentPassword" required type="password" autoComplete="current-password"/></label>
   <label>Sandi baru<input name="newPassword" required minLength={8} type="password" autoComplete="new-password"/>
    <small>Minimal 8 karakter, maksimal 72 byte.</small></label>
   <label>Ulangi sandi baru<input name="confirm" required minLength={8} type="password" autoComplete="new-password"/></label>
   {error&&<p role="alert">{error}</p>}
   {done&&<p role="status">Sandi diubah. Sesi lama sudah dicabut.</p>}
   <button className="primary" disabled={busy}>{busy?'Menyimpan…':'Simpan sandi baru'}</button>
  </form>
 </article>
}
