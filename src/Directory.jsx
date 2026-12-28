import AdminAccounts from './AdminAccounts.jsx'
import {online} from './api.js'
import React,{useState} from 'react'
import {Accounts} from './Access.jsx'
import Avatar from './Avatar.jsx'
import Editor from './Editor.jsx'
import {areas} from '../demo.js'
import './styles/directory.css'

function MemberRow({member,role,me}){
 const {name,area,car}=member
 const allowed=role==='admin'||(role==='korwil'&&areas.includes(area)&&me?.area===area)
 const label=<>
  <Avatar name={name}/>
  <span className="member-name"><b>{name}</b><small>{area}</small></span>
  <span className="member-car">{car}</span>
 </>
 if(!allowed)return <div className="member-line">{label}</div>
 const form=member.intake
 const consent=form?.consent===true
 const empty=form?'Tidak diisi':'Belum tersedia'
 const fields=[
  ['Nama lengkap',name],
  ['Wilayah keanggotaan',area],
  ['Mobil terdaftar',car],
  ['Nomor anggota AXCN',consent?form.membershipNumber||empty:'Belum tersedia'],
  ['Email untuk akses portal',consent?form.email||empty:'Belum tersedia'],
  ['Persetujuan pendataan',consent?'Disetujui':form?.consent===false?'Tidak disetujui':'Belum tercatat']
 ]
 return <details className="member-record" name="member-record">
  <summary className="member-line">
   {label}
   <span className="member-toggle"><span>Detail</span><span>Tutup</span></span>
  </summary>
  <div className="member-info">
   <h2>Data anggota</h2>
   {form&&!online&&<p>Contoh jawaban Google Form dengan data fiktif.</p>}
   {!form&&<p>{online?'Data tambahan dari Google Form belum tersedia di portal.':'Belum ada isian formulir untuk anggota ini.'}</p>}
   <dl>{fields.map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
  </div>
 </details>
}

export default function Directory({members,accounts,initialManage=false,initialArea="",startAdd=false,...ctx}){
 const [manage,setManage]=useState(initialManage)
 const admin=ctx.role==='admin'&&(online||accounts)
 const tabs=admin&&<div className="row">
  <button aria-pressed={!manage} onClick={()=>setManage(false)}>Direktori</button>
  <button aria-pressed={manage} onClick={()=>setManage(true)}>Kelola akun</button>
 </div>
 const [q,query]=useState(''),[area,region]=useState(initialArea),[car,vehicle]=useState('')
 if(online&&ctx.guest)return <><h1>Anggota</h1><p className="panel">Masuk sebagai anggota untuk melihat direktori.</p></>
 if(manage&&admin)return <><h1>Anggota</h1>{tabs}{online?<AdminAccounts expire={ctx.expire}/>:<Accounts accounts={accounts} save={ctx.save}/> }</>
 const shown=members.map((member,index)=>({member,index})).filter(({member:m})=>m.name.toLowerCase().includes(q.toLowerCase().trim())&&(!area||m.area===area)&&(!car||car===m.car))
 return <><h1>Anggota</h1>{tabs}<Editor member initialOpen={startAdd} {...ctx}/><div className="filters"><input type="search" aria-label="Cari nama" placeholder="Cari nama anggota" value={q} onChange={e=>query(e.target.value)}/>
 <select aria-label="Wilayah" value={area} onChange={e=>region(e.target.value)}><option value="">Semua wilayah</option>{areas.map(a=><option key={a}>{a}</option>)}</select><select aria-label="Mobil" value={car} onChange={e=>vehicle(e.target.value)}><option value="">Semua mobil</option><option>Avanza</option><option>Xenia</option></select></div>
 <div className="directory-count"><small role="status">{shown.length} dari {members.length} anggota</small>
 {(q||area||car)&&<button className="link" onClick={()=>{query('');region('');vehicle('')}}>Hapus filter</button>}</div>
 {ctx.role==='korwil'&&<p className="directory-scope">Kamu bisa membuka detail anggota wilayah {ctx.me?.area}.</p>}
 <div className="panel member-list">{shown.map(({member,index})=><MemberRow key={JSON.stringify([index,member.name,member.area,member.car])} member={member} role={ctx.role} me={ctx.me}/>)}
 {!shown.length&&<p role="status">Anggota tidak ditemukan.</p>}</div></>
}
