import React, {useState} from 'react'
import {online,trial} from './api.js'
import {feedResults,upcoming} from './portal.js'
import {todayWIB} from '../server/src/eventRules.js'
import Icon from './Icon.jsx'
import {siteURL} from './album.js'
import Avatar from './Avatar.jsx'
import Editor from './Editor.jsx'
import PostCard from './PostCard.jsx'
import StaffOverview from './StaffOverview.jsx'
import Schedule from './Schedule.jsx'
import {roles} from './Navbar.jsx'
import './styles/dashboard.css'

function Overview({data,role,go}){
 const me=data.profile
 const joined=data.events.filter(event=>!event.cancelled&&(event.registered||event.waiting)).length
 const pending=data.accounts?.filter(member=>!member.login).length
 const local=data.members.filter(member=>member.area===me?.area).length
 const action=role==='admin' ? [pending==null?'Kelola akun':pending+' anggota tanpa akun','Anggota','accounts']
  :role==='korwil' ? [local+' anggota di wilayah saya','Anggota','area:'+me.area]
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
 const [query,search]=useState('')
 const [imageFailed,hideImage]=useState(false)
 const agenda=upcoming(data.events)
 const hero=agenda.find(e=>e.registered&&e.open&&!e.attendedAt)??agenda[0]
 const waiting=hero?.waiting>0
 const full=hero?.capacity&&hero.count>=hero.capacity
 const reminders=data.events.filter(e=>(e.registered||e.waiting)&&!e.attendedAt&&e!==hero&&
  (e.cancelled||e.waiting||e.open||e.date===todayWIB()||e.date===todayWIB(Date.now()+86400000))&&e.date>=todayWIB())
 const news=data.posts.find(p=>p.tag==='Pengumuman')
 const photoId=hero?.type==='Kopsan'?38:hero?.type==='Kopdar'?40:311
 const archivePhoto=online||trial||import.meta.env.DEV?'/album/'+photoId+'.jpg':
  globalThis.location?.hostname==='eralsadewa.github.io'?siteURL+'/album/'+photoId+'.jpg':globalThis.AXCN_ALBUM?.[photoId]
 const tags=['Semua',...new Set(data.posts.map(post=>post.tag))]
 const posts=feedResults(data.posts,filter,query)
 return <>
  <Overview data={data} role={ctx.role} go={go}/>
  {ctx.me&&(reminders.length>0||news)&&<aside className="reminders" aria-label="Pengingat">
   {reminders.map(e=><button key={e.id} onClick={()=>go('Acara',e.id)}>{e.cancelled?'Dibatalkan':e.waiting?'Antrean '+e.waiting:e.open?'Waktunya absen':e.date===todayWIB()?'Hari ini':'Besok'} · {e.name} →</button>)}
   {news&&<button onClick={()=>{setFilter('Pengumuman');search('');document.getElementById('kabar')?.scrollIntoView()}}>Pengumuman · {news.title||news.body.slice(0,65)} →</button>}
  </aside>}
  <StaffOverview data={data} role={ctx.role} go={go}/>
  {hero&&<section className="hero"><div>
   <small>{hero.open?'ABSENSI DIBUKA':hero.date===todayWIB()?'HARI INI':hero.date===todayWIB(Date.now()+86400000)?'BESOK':'AGENDA TERDEKAT'}</small>
   <strong>{hero.required?'WAJIB UNTUK ANGGOTA':'AGENDA REGIONAL'}</strong>
   <h2>{hero.name}</h2>
   <p>{new Date(hero.date+'T12:00:00').toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}<br/>{hero.place} · {hero.time} WIB</p>
   {waiting&&<p role="status">Daftar tunggu nomor {hero.waiting}</p>}
   {hero.registered&&<p role="status">{hero.attendedAt?'Kehadiran tercatat':'Sudah terdaftar'}</p>}
   {hero.version===2&&<div className="hero-progress"><Icon name="Anggota"/>{hero.count} ikut · {hero.present} hadir</div>}
   {!waiting&&!hero.registered&&ctx.me&&!ctx.me.staffOnly&&!hero.questions?.length&&!hero.extra&&<p className="hero-profile">Untuk panitia · {[ctx.me.name,ctx.me.area,ctx.me.car,...(hero.profileFields??[]).map(k=>ctx.me[k])].filter(Boolean).join(' · ')}</p>}
   <div className="hero-actions">
    {!waiting&&!hero.registered&&ctx.me&&!ctx.me.staffOnly&&!hero.questions?.length&&!hero.extra&&
     <button className="primary" onClick={()=>ctx.save('registrations',{id:hero.id,revision:hero.revision})}>{full?'Masuk daftar tunggu':'Saya ikut'}</button>}
    <button className={hero.registered&&hero.open&&!hero.attendedAt?"primary":"details"} onClick={()=>go('Acara',hero.id)}>{hero.registered&&!hero.attendedAt&&hero.open?'Absen sekarang':!waiting&&!hero.registered&&ctx.me&&!ctx.me.staffOnly&&(hero.extra||hero.questions?.length)?(full?'Masuk daftar tunggu':'Saya ikut'):waiting?'Cek antrean':ctx.me?.staffOnly?'Kelola acara':'Detail acara'}</button>
   </div>
  </div>{archivePhoto&&!imageFailed&&<figure><img src={archivePhoto} alt="Foto bersama anggota AXCN Banten" onError={()=>hideImage(true)}/><figcaption>Arsip AXCN Banten</figcaption></figure>}</section>}
  <div className="columns"><section>
   <div className="feed-title" id="kabar"><h2>Kabar komunitas</h2>
   <Editor {...ctx} save={async(...args)=>{
    const ok=await ctx.save(...args)
    if(ok){setFilter('Semua');search('')}
    return ok
   }}/></div>
   <div className="feed-search"><Icon name="cari"/><input type="search" placeholder="Cari kabar atau penulis" aria-label="Cari kabar atau penulis" value={query} onChange={e=>search(e.target.value)}/></div>
   {tags.length>2&&<div className="feed-filter" role="group" aria-label="Jenis kabar">
    {tags.map(tag=><button key={tag} aria-pressed={filter===tag} onClick={()=>setFilter(tag)}>{tag}</button>)}
   </div>}
   {query&&<small role="status">{posts.length} kabar ditemukan <button className="link" onClick={()=>search('')}>Hapus pencarian</button></small>}
   {posts.map(p=><PostCard key={p.id} post={p} {...ctx}/>)}
   {!query&&!posts.length&&<p>Belum ada kabar. <button onClick={()=>go('Acara')}>Lihat acara</button></p>}
  </section><Schedule events={agenda.slice(0,3)} go={go}/></div>
 </>
}
