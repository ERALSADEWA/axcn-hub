import React, {useState} from 'react'
import {online} from './api.js'
import Avatar from './Avatar.jsx'
import Editor from './Editor.jsx'
import PostCard from './PostCard.jsx'
import Schedule from './Schedule.jsx'
import {roles} from './Navbar.jsx'
import './styles/dashboard.css'

function Overview({data,role,go}){
 const me=data.profile
 const joined=data.events.filter(event=>event.registered).length
 const pending=data.accounts?.filter(member=>!member.login).length
 const local=data.members.filter(member=>member.area===me?.area).length
 const action=role==='admin' ? [pending==null?'Kelola akun':pending+' anggota tanpa akun','Anggota','accounts']
  :role==='korwil' ? [local+' anggota di wilayah saya','Anggota']
  :me ? [joined+' acara saya','Profil']
  :online?['Lihat agenda','Acara']
  :[data.members.length+' anggota','Anggota']
 return <div className="overview">
  <div className="row">
   {me&&<Avatar name={me.name}/>}
   <div><small>{role==='korwil'?'Korwil '+me.area:roles[role]||'Anggota'}{me&&' · '+me.login}</small>
   <h1>{me?'Halo, '+me.name:'Selamat datang di AXCN Banten'}</h1></div>
  </div>
  <button className="link" onClick={()=>go(action[1],action[2])}>{action[0]} →</button>
 </div>
}

export default function Dashboard({data,go,...ctx}){
 const [filter,setFilter]=useState('Semua')
 const hero=data.events[0]
 const tags=['Semua',...new Set(data.posts.map(post=>post.tag))]
 const posts=data.posts.filter(post=>filter==='Semua'||post.tag===filter)
 return <>
  <Overview data={data} role={ctx.role} go={go}/>
  {hero&&<section className="hero"><div>
   <strong>{hero.required?'WAJIB UNTUK ANGGOTA':'AGENDA REGIONAL'}</strong>
   <h2>{hero.name}</h2>
   <p>{new Date(hero.date+'T12:00:00').toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}<br/>{hero.place} · {hero.time} WIB</p>
   {hero.registered?<p role="status">Sudah konfirmasi · Absensi di lokasi</p>:ctx.me&&hero.required&&!hero.extra&&
    <button className="primary" onClick={()=>ctx.save('registrations',{id:hero.id})}>Konfirmasi hadir</button>}
   <button className="details" onClick={()=>go('Acara',hero.id)}>Detail acara</button>
  </div></section>}
  <div className="columns"><section>
   <h2>Kabar komunitas</h2>
   <Editor {...ctx} save={async(...args)=>{
    const ok=await ctx.save(...args)
    if(ok)setFilter('Semua')
    return ok
   }}/>
   {tags.length>2&&<div className="feed-filter" role="group" aria-label="Jenis kabar">
    {tags.map(tag=><button key={tag} aria-pressed={filter===tag} onClick={()=>setFilter(tag)}>{tag}</button>)}
   </div>}
   {posts.map(p=><PostCard key={p.id} post={p} {...ctx}/>)}
   {!posts.length&&<p>Belum ada kabar. <button onClick={()=>go('Acara')}>Lihat acara</button></p>}
  </section><Schedule events={data.events} go={go}/></div>
 </>
}
