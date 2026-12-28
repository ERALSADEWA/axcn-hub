import React from 'react'
import {areas} from '../demo.js'
import {online} from './api.js'
import {areaSummary} from './portal.js'
import {getMedia} from './media.js'

export default function StaffOverview({role,data,go}){
 const groups=areaSummary(data.members,areas,role,data.profile?.area)
 if(!groups.length)return null
 const total=groups.reduce((sum,g)=>sum+g.total,0)
 const pending=!online&&role==='admin'?getMedia().items.filter(m=>m.status==='pending').length:null
 return <section className="staff panel" aria-label="Ringkasan pengurus">
  <div className="staff-title">
   <h2>{role==='admin'?'Regional Banten':'Wilayah '+data.profile.area}</h2>
   <span>{total} anggota</span>
  </div>
  <div className="staff-list">
   {groups.map(group=><button key={group.area} onClick={()=>go('Anggota','area:'+group.area)}
    aria-label={'Lihat anggota '+group.area}>
    <span>{group.area} <b>{group.total}</b></span>
    <meter min="0" max={total||1} value={group.total} aria-label={'Anggota '+group.area}/>
    <small>{group.avanza} Avanza · {group.xenia} Xenia{group.ertiga?` · ${group.ertiga} Ertiga`:''}</small>
   </button>)}
  </div>
  <div className="staff-links">
   <button onClick={()=>go('Anggota','new-member')}>Tambah anggota</button>
   <button onClick={()=>go('Acara')}>Lihat acara</button>
   {pending!==null&&<button onClick={()=>go('Media')}>{pending} foto menunggu tinjauan</button>}
  </div>
 </section>
}
