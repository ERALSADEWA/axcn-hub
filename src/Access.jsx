import React,{useState} from 'react'
import {online,request} from './api.js'
import {ArchiveCover,EntryHeader} from './Brand.jsx'
import {todayWIB} from '../server/src/eventRules.js'
import {qrImage} from './checkin.js'
import Avatar from './Avatar.jsx'
import {roles} from './Navbar.jsx'
import './styles/access.css'

const examples=[['Anggota','AX-001'],['Korwil','AX-005'],['Superadmin','AX-002']]
export function Login({enter}){
 const [identifier,setIdentifier]=useState('')
 const [error,setError]=useState('')
 const [pending,setPending]=useState(false)
 async function login(value){
  setPending(true)
  setError('')
  try{
   const result=await request('guest','demo-login',{identifier:value})
   enter(result.key)
  }catch(err){setError(err.message)}
  finally{setPending(false)}
 }
 return <main className="app access"><EntryHeader/>
  <div className="entry">
   <ArchiveCover/>
   <div className="entry-body">
    <strong className="entry-label">PORTAL ANGGOTA · DEMO</strong>
    <h1>Masuk ke AXCN</h1>
    <p>Gunakan data fiktif. Hanya Superadmin yang bisa membuat akun.</p>
    <form onSubmit={e=>{e.preventDefault();login(identifier)}}>
     <label>Nama lengkap, ID atau email demo
      <input value={identifier} onChange={e=>setIdentifier(e.target.value)} placeholder="Contoh: AX-001" required maxLength={80} autoComplete="off" autoCapitalize="none"/>
     </label>
     {error&&<p role="alert">{error}</p>}
     <button className="primary" disabled={pending}>Masuk demo →</button>
    </form>
    <small>Atau coba langsung sebagai</small>
    <div className="entry-options">{examples.map(([name,id])=>
     <button key={id} disabled={pending} onClick={()=>login(id)}>{name}<small>{id}</small></button>)}</div>
    <small>Korwil Serci dapat dicoba lewat ID AX-007 atau AX-008.</small>
    <button className="link" disabled={pending} onClick={()=>enter('guest')}>Lanjut sebagai pengunjung →</button>
   </div>
  </div>
 </main>
}

export function Accounts({accounts,save}){
 const [q,search]=useState('')
 const [notice,setNotice]=useState('')
 const active=accounts.filter(a=>a.login).length
 const shown=accounts.filter(a=>[a.name,a.login,a.area].some(v=>v?.toLowerCase().includes(q.trim().toLowerCase())))
 return <article className="account-list">
  <small>SUPERADMIN</small><h2>Kelola akun</h2>
  <p>{active} akun aktif · {accounts.length-active} anggota tanpa akun</p>
  <input type="search" aria-label="Cari akun" placeholder="Cari nama, ID atau wilayah" value={q} onChange={e=>search(e.target.value)}/>
  {notice&&<p role="status">{notice}</p>}
  {!shown.length&&<p>Anggota tidak ditemukan.</p>}
  {shown.map(a=><div className="person row" key={a.id}>
   <div>{a.name}<small>{a.area}</small></div>
   {a.login?<span>{a.login}</span>:<button className="link" onClick={async()=>{
    if(await save('accounts',{id:a.id}))setNotice('Akun untuk '+a.name+' dibuat. Gunakan ID pada baris anggota untuk masuk.')
   }}>Buat akun</button>}
  </div>)}
 </article>
}

function Identity({login}){
 const [show,toggle]=useState(false)
 const image=show?qrImage('AXCN-ID:'+encodeURIComponent(login)):null
 return <div className="member-id">
  <button className="primary" aria-expanded={show} onClick={()=>toggle(!show)}>{show?'Tutup QR':'Tampilkan QR anggota'}</button>
  {image&&<><svg role="img" aria-label="QR ID anggota" viewBox={'0 0 '+image.size+' '+image.size} shapeRendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d={image.path} fill="black"/></svg>
  <small>QR ini berisi ID anggota. Untuk absen, buka menu Acara.</small></>}
 </div>
}
export function Profile({me,role,events,go,logout}){
 if(!me)return <article><h2>Mode pengunjung</h2><button className="link" onClick={logout}>Masuk ke portal</button></article>
 const joined=events.filter(e=>e.registered||e.waiting).sort((a,b)=>b.date.localeCompare(a.date))
 return <div className="member-profile">
  <article>
   <div className="row"><Avatar name={me.name}/><div><h2>{me.name}</h2><small>{roles[role]||'Anggota'} · {me.staffOnly?'Pengelola web':me.area}</small></div></div>
   {!me.staffOnly&&me.login&&<Identity login={me.login}/>}
   <dl>{[[online?'ID':'ID demo',me.login],[online?'Email':'Email demo',me.email],...(me.staffOnly?[]:[['Mobil',me.car]])].map(([label,value])=>
    <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
   <button className="link" onClick={logout}>{online?'Keluar dari akun':'Keluar dari demo'}</button>
  </article>
  {me.staffOnly?<article><h2>Pengelolaan acara</h2><p>Akun staf tidak tercantum di direktori anggota.</p>
   <button className="primary" onClick={()=>go('Acara')}>Kelola acara</button></article>:<article><h2>Acara saya</h2><p>Hadir di {joined.filter(e=>e.attendedAt).length} kegiatan</p>
   {joined.length?joined.map(e=><button className="joined-event" key={e.id} onClick={()=>go('Acara',e.id)}><b>{e.name} ↗</b><small>{new Date(e.date+'T12:00:00').toLocaleDateString('id-ID',{dateStyle:'long'})} · {e.place} · {e.time} WIB · {e.cancelled?'Dibatalkan':e.attendedAt?'Hadir':e.date<todayWIB()?(e.waiting?'Tidak mendapat tempat':'Tidak hadir'):e.waiting?'Antrean '+e.waiting:e.open?'Absensi dibuka':'Terdaftar'}</small></button>):<p>Belum ada acara yang kamu ikuti.</p>}
   <button className="primary" onClick={()=>go('Acara')}>Lihat agenda →</button>
  </article>}
 </div>
}
