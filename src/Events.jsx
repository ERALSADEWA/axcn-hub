import React from 'react'
import DateBlock from './DateBlock.jsx'
export default function Events({events,focus,role,save,me}){
 return <><h1>Acara</h1>{[...events].sort((a,b)=>Number(b.id===focus)-Number(a.id===focus)).map(e=><article key={e.id}><div className="row"><DateBlock event={e}/><div><h2>{e.name}</h2><small>{e.place} · {e.time} WIB · Gratis</small></div></div>
 <p>{e.required?'Wajib untuk semua anggota. Kehadiran dicatat di lokasi.':'Keikutsertaan sukarela.'}</p>
 {e.registered?<strong role="status">{e.required?'Kehadiran sudah dikonfirmasi':'Sudah terdaftar'}</strong>:!me?<p>Pilih Member di menu Demo untuk mendaftar.</p>:<form onSubmit={ev=>{ev.preventDefault();save('registrations',{id:e.id,...Object.fromEntries(new FormData(ev.currentTarget))})}}>
 <p>Data untuk panitia · {me.name}{e.extra?' · '+me.car:''}</p>
 {e.extra&&<label>Jumlah penumpang selain pengemudi<input type="number" name="passengers" min="0" max="6" required/></label>}
 <button className="primary">{e.required?'Konfirmasi hadir':'Daftar'}</button></form>}</article>)}</>
}
