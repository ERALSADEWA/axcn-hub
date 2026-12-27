import AdminAccounts from './AdminAccounts.jsx'
import {online} from './api.js'
import React,{useState} from 'react'
import {Accounts} from './Access.jsx'
import Avatar from './Avatar.jsx'
import Editor from './Editor.jsx'
import {areas} from '../demo.js'
export default function Directory({members,accounts,initialManage=false,...ctx}){
 const [manage,setManage]=useState(initialManage)
 const admin=ctx.role==='admin'&&(online||accounts)
 const tabs=admin&&<div className="row">
  <button aria-pressed={!manage} onClick={()=>setManage(false)}>Direktori</button>
  <button aria-pressed={manage} onClick={()=>setManage(true)}>Kelola akun</button>
 </div>
 const [q,query]=useState(''),[area,region]=useState(''),[car,vehicle]=useState('')
 if(online&&ctx.guest)return <><h1>Anggota</h1><p className="panel">Masuk sebagai anggota untuk melihat direktori.</p></>
 if(manage&&admin)return <><h1>Anggota</h1>{tabs}{online?<AdminAccounts expire={ctx.expire}/>:<Accounts accounts={accounts} save={ctx.save}/> }</>
 const shown=members.filter(m=>m.name.toLowerCase().includes(q.toLowerCase().trim())&&(!area||m.area===area)&&(!car||car===m.car))
 return <><h1>Anggota</h1>{tabs}<Editor member {...ctx}/><div className="filters"><input type="search" aria-label="Cari nama" placeholder="Cari nama anggota" value={q} onChange={e=>query(e.target.value)}/>
 <select aria-label="Wilayah" value={area} onChange={e=>region(e.target.value)}><option value="">Semua wilayah</option>{areas.map(a=><option key={a}>{a}</option>)}</select><select aria-label="Mobil" value={car} onChange={e=>vehicle(e.target.value)}><option value="">Semua mobil</option><option>Avanza</option><option>Xenia</option></select></div>
 <div className="directory-count"><small role="status">{shown.length} dari {members.length} anggota</small>
 {(q||area||car)&&<button className="link" onClick={()=>{query('');region('');vehicle('')}}>Hapus filter</button>}</div>
 <div className="panel">{shown.map((m,i)=><div className="person row" key={i}><Avatar name={m.name}/><div><b>{m.name}</b><small>{m.area}</small></div><span>{m.car}</span></div>)}
 {!shown.length&&<p role="status">Anggota tidak ditemukan. <button className="link" onClick={()=>{query('');region('');vehicle('')}}>Hapus filter</button></p>}</div></>
}
