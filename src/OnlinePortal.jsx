import {TrialLinks} from './TrialAccess.jsx'
import PhotoPicker from './PhotoPicker.jsx'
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
   <TrialLinks/>
  </div>
 </div></main>
}

export function PhotoUpload({expire}){
 const [busy,setBusy]=useState(false)
 const [url,setUrl]=useState('')
 const [file,pick]=useState(null)
 const [error,fail]=useState('')
 async function upload(event){
  event.preventDefault()
  if(!file||busy)return
  const form=event.currentTarget
  setBusy(true);fail('');setUrl('')
  try{
   setUrl(await uploadPhoto(file))
   form.reset()
   pick(null)
  }catch(e){if(e.status===401)expire();else fail(e.message)}
  finally{setBusy(false)}
 }
 return <article><h2>Unggah foto uji</h2>
  <p>Foto disimpan di Cloudinary dan bisa dibuka lewat tautan. Gunakan gambar contoh tanpa data pribadi.</p>
  <form onSubmit={upload}>
   <PhotoPicker busy={busy} file={file} onFile={f=>{pick(f);fail('');setUrl('')}}/>
   <button className="primary" disabled={!file||busy}>{busy?'Mengunggah…':'Unggah foto'}</button>
  </form>
  {error&&<p role="alert">{error}</p>}
  {url&&<p role="status">Foto tersimpan. <a href={url} target="_blank" rel="noreferrer">Buka foto</a></p>}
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
