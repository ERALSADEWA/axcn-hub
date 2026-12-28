import AdminAccounts from './AdminAccounts.jsx'
import {online} from './api.js'
import React,{useState} from 'react'
import {Accounts} from './Access.jsx'
import Avatar from './Avatar.jsx'
import Editor from './Editor.jsx'
import {areas} from '../demo.js'
import MemberReview from './MemberReview.jsx'
import {directoryRows,hasDetail,reviewLabels} from './memberDirectory.js'
import './styles/directory.css'

function MemberRow({member,role,me,state,save}){
 const {name,area,car}=member
 const allowed=hasDetail(member,role,me?.area)
 const label=<>
  <Avatar name={name}/>
  <span className="member-name"><b>{name}</b><small>{area}</small>
   {!online&&allowed&&<small className="review-state" data-state={state}>{reviewLabels[state]}</small>}
  </span>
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
   {!online&&<MemberReview key={member.review?.version} member={member} save={save}/>}
  </div>
 </details>
}

export default function Directory({members,accounts,initialManage=false,initialArea="",startAdd=false,...ctx}){
 const [manage,setManage]=useState(initialManage)
 const admin=ctx.role==='admin'&&(online||accounts)
 const tabs=admin&&<div className="directory-tabs" role="group" aria-label="Pengelolaan anggota">
  <button aria-pressed={!manage} onClick={()=>setManage(false)}>Direktori</button>
  <button aria-pressed={manage} onClick={()=>setManage(true)}>Kelola akun</button>
 </div>
 const [q,query]=useState(''),[area,region]=useState(initialArea),[car,vehicle]=useState('')
 const [order,sort]=useState(''),[status,filter]=useState('')
 if(online&&ctx.guest)return <><h1>Anggota</h1><p className="panel">Masuk sebagai anggota untuk melihat direktori.</p></>
 if(manage&&admin)return <><h1>Anggota</h1>{tabs}{online?<AdminAccounts expire={ctx.expire}/>:<Accounts accounts={accounts} save={ctx.save}/> }</>
 const {role,me,save}=ctx
 const showReview=!online&&['admin','korwil'].includes(role)
 const canSearchIntake=members.some(m=>hasDetail(m,role,me?.area)&&m.intake?.consent===true)
 const {rows,counts}=directoryRows(members,role,me?.area,{q,area,car,order,status})
 const reset=()=>{query('');region('');vehicle('');sort('');filter('')}
 return <>
  <h1>Anggota</h1>
  <div className="directory-toolbar">{tabs}<Editor member initialOpen={startAdd} {...ctx}/></div>
  <div className="filters directory-filters">
   <label>Cari anggota
    <input type="search" autoComplete="off" placeholder={canSearchIntake?'Nama, nomor anggota, atau email':'Nama, wilayah, atau mobil'} value={q} onChange={e=>query(e.target.value)}/>
   </label>
   <label>Wilayah<select aria-label="Wilayah" value={area} onChange={e=>region(e.target.value)}>
    <option value="">Semua wilayah</option>{areas.map(a=><option key={a}>{a}</option>)}
   </select></label>
   <label>Mobil<select aria-label="Mobil" value={car} onChange={e=>vehicle(e.target.value)}>
    <option value="">Semua mobil</option><option>Avanza</option><option>Xenia</option><option>Ertiga</option>
   </select></label>
   <label>Urutkan<select value={order} onChange={e=>sort(e.target.value)}>
    <option value="">Urutan awal</option><option value="asc">Nama A–Z</option>
    <option value="desc">Nama Z–A</option><option value="area">Wilayah</option>
   </select></label>
  </div>
  {role==='korwil'&&<p className="directory-scope">Kamu bisa membuka detail anggota wilayah {me?.area}.</p>}
  {showReview&&<section className="review-filter" aria-label="Verifikasi formulir">
   <h2>Verifikasi formulir</h2>
   <small>Simulasi untuk pengurus. Pilih status untuk menyaring daftar, lalu tekan lagi untuk melihat semua.</small>
   <div>{Object.entries(reviewLabels).map(([value,label])=>
    <button key={value} aria-pressed={status===value} onClick={()=>filter(status===value?'':value)}>
     {label}<b>{counts[value]}</b>
    </button>)}</div>
  </section>}
  <div className="directory-count"><small role="status">{rows.length} dari {members.length} anggota</small>
   {(q||area||car||order||status)&&<button className="link" onClick={reset}>Hapus filter</button>}
  </div>
  <div className="panel member-list">
   {rows.map(({member,index,state})=><MemberRow key={member.memberId??JSON.stringify([index,member.name,member.area,member.car])}
    {...{member,state,role,me,save}}/>)}
   {!rows.length&&<p role="status">{status?'Tidak ada anggota dengan status ini dalam hasil pencarian.':'Anggota tidak ditemukan.'}</p>}
  </div>
 </>
}
