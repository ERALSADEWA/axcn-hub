import React,{useEffect,useState} from 'react'
import {api,unlinkedMembers} from './online.js'

export default function AdminAccounts({expire}){
 const [rows,setRows]=useState(null)
 const [selected,select]=useState(null)
 const [q,search]=useState('')
 const [message,notify]=useState('')
 const [error,fail]=useState('')
 const [busy,wait]=useState(false)
 const [revision,reload]=useState(0)
 useEffect(()=>{
  let active=true
  setRows(null)
  fail('')
  unlinkedMembers().then(list=>{if(active)setRows(list)}).catch(e=>{
   if(!active)return
   if(e.status===401)return expire()
   fail(e.status===404?'Daftar anggota tanpa akun belum tersedia di server. Direktori tetap bisa digunakan.':e.message)
  })
  return ()=>{active=false}
 },[revision])
 async function create(event){
  event.preventDefault()
  if(busy||!selected)return
  const fields=new FormData(event.currentTarget)
  const login=fields.get('login').trim()
  const email=fields.get('email').trim()
  const password=fields.get('password')
  if(!login||!email||password!==fields.get('confirm'))return fail('Periksa ID, email dan kecocokan sandi.')
  wait(true)
  fail('')
  try{
   await api('register',{memberId:selected.id,login,email,password})
   notify('Akun '+login+' untuk '+selected.name+' berhasil dibuat.')
   select(null)
   search('')
   reload(n=>n+1)
  }catch(e){
   if(e.status===401)return expire()
   fail(e.message)
  }finally{wait(false)}
 }
 const shown=rows?.filter(m=>[m.name,m.area,m.car,m.id].some(s=>s.toLowerCase().includes(q.trim().toLowerCase())))
 return <article className="account-list">
  <small>SUPERADMIN</small><h2>{selected?'Buat akun anggota':'Anggota tanpa akun'}</h2>
  {message&&<p role="status">{message}</p>}
  {error&&<div role="alert">{error}</div>}
  {selected?<form onSubmit={create}>
   <p><strong>{selected.name}</strong> · {selected.area} · {selected.car}<small>ID anggota {selected.id}</small></p>
   <p>Gunakan email dan sandi khusus pengujian. Akun baru mendapat peran anggota.</p>
   <label>ID login<input name="login" required maxLength={80} autoComplete="off"/></label>
   <label>Email uji<input name="email" required type="email" autoComplete="off"/></label>
   <label>Sandi uji, minimal 8 karakter<input name="password" type="password" required minLength={8} autoComplete="new-password"/></label>
   <label>Ulangi sandi<input name="confirm" type="password" required minLength={8} autoComplete="new-password"/></label>
   <button className="primary" disabled={busy}>{busy?'Menyimpan…':'Simpan akun'}</button>
   <button type="button" disabled={busy} onClick={()=>{select(null);fail('');reload(n=>n+1)}}>Batal</button>
  </form>:!rows?error?<button className="link" onClick={()=>reload(n=>n+1)}>Coba lagi</button>:<p>Memuat daftar…</p>:<>
   <p>{rows.length?rows.length+' anggota menunggu pembuatan akun.':'Semua anggota sudah punya akun.'}</p>
   {!!rows.length&&<input type="search" value={q} placeholder="Nama, wilayah, mobil atau ID" aria-label="Cari anggota tanpa akun" onChange={e=>search(e.target.value)}/>}
   {!!rows.length&&!shown.length&&<p>Tidak ada anggota yang cocok.</p>}
   {shown.map(m=><div key={m.id} className="person row">
    <div>{m.name}<small>{m.area} · {m.car}</small><small>ID anggota {m.id}</small></div>
    <button className="link" onClick={()=>{notify('');select(m)}}>Buat akun</button>
   </div>)}
  </>}
 </article>
}
