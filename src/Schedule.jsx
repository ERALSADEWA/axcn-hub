import React from 'react'
import DateBlock from './DateBlock.jsx'
export default function Schedule({events,go}){
 return <aside className="panel"><div className="row title"><h2>Agenda</h2><button className="link" onClick={()=>go('Acara')}>Lihat semua</button></div>
 {!events.length&&<small>Belum ada agenda mendatang.</small>}
 {events.map(e=><button className="event row" key={e.id} onClick={()=>go('Acara',e.id)}><DateBlock event={e}/><span>{e.name}<small>{e.place} · {e.time} WIB</small>{e.registered&&<small>{e.attendedAt?'Hadir':e.open?'Absen sekarang':'Sudah terdaftar'}</small>}</span></button>)}</aside>
}
