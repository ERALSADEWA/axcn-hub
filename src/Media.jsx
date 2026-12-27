import React,{useState} from 'react'
import {getMedia,submitMedia} from './media.js'
import PhotoPicker from './PhotoPicker.jsx'
import VideoPreview from './VideoPreview.jsx'
import './styles/media.css'

const labels={pending:'Menunggu',approved:'Disetujui',rejected:'Ditolak'}
function dataURL(file){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader()
  reader.onload=()=>resolve(reader.result)
  reader.onerror=()=>reject(Error('Foto tidak dapat dibaca.'))
  reader.readAsDataURL(file)
 })
}
export default function Media({me,role}){
 const [state,refresh]=useState(getMedia)
 const [file,pick]=useState(null)
 const [query,search]=useState('')
 const [tab,change]=useState('pending')
 const [album,filter]=useState('')
 const [busy,wait]=useState(false)
 const [message,notify]=useState('')
 const [error,fail]=useState('')
 const [reject,setReject]=useState(null)
 const admin=role==='admin'
 const items=state.items.filter(i=>(admin||i.owner===me.login)&&(!album||album===i.album)&&[i.author,i.title,i.area].some(v=>v?.toLowerCase().includes(query.trim().toLowerCase())))
 const shown=items.filter(i=>i.status===tab)
 function commit(action,notice){
  fail('');notify('')
  try{
   refresh(submitMedia({...me,role},action))
   setReject(null);notify(notice)
   return true
  }catch(e){fail(e.message);return false}
 }
 async function upload(e){
  e.preventDefault()
  if(!file||busy)return
  const form=e.currentTarget
  const fields=new FormData(form)
  wait(true);fail('');notify('')
  try{
   const src=await dataURL(file)
   if(commit({type:'submit',src,title:fields.get('title'),album:fields.get('album')},'Foto menunggu persetujuan Superadmin.')){
    form.reset();pick(null);change('pending');filter('');search('')
   }
  }catch(e){fail(e.message)}finally{wait(false)}
 }
 const options=state.albums.map(a=><option key={a}>{a}</option>)
 return <section className="media-page">
  <h1>{admin?'Kelola media':'Foto saya'}</h1>
  <p>Simulasi di tab ini. Gunakan foto contoh. Data hilang saat halaman dimuat ulang.</p>
  <div className="media-layout">
   <div>
    <form className="panel" onSubmit={upload}>
     <h2>Ajukan foto</h2>
     <label>Album<select name="album">{options}</select></label>
     <label>Judul foto<input name="title" placeholder="Contoh: Kopdar akhir tahun" maxLength={80} required/></label>
     <PhotoPicker busy={busy} file={file} onFile={pick}/>
     <button className="primary" disabled={busy||!file}>{busy?'Mengolah…':'Kirim untuk ditinjau'}</button>
    </form>
    {admin&&<form className="panel" onSubmit={e=>{
     e.preventDefault()
     const title=e.currentTarget.elements.title.value
     if(commit({type:'album',title},'Album dibuat. Anggota bisa memilihnya saat mengajukan foto.'))e.currentTarget.reset()
    }}><label>Album baru<input name="title" required maxLength={48} placeholder="Nama kegiatan dan tahun"/></label>
    <button className="link">Buat album</button></form>}
   </div>
   <div>
    {error&&<div role="alert">{error}</div>}
    {message&&<p role="status">{message}</p>}
    <label>Cari di media<input type="search" value={query} placeholder="Judul, pengirim, atau wilayah" onChange={e=>search(e.target.value)}/></label>
    <select aria-label="Filter album" value={album} onChange={e=>filter(e.target.value)}><option value="">Semua album</option>{options}</select>
    <div className="feed-filter">{Object.entries(labels).map(([id,label])=>
     <button key={id} aria-pressed={tab===id} onClick={()=>{change(id);setReject(null);fail('');notify('')}}>{label} ({items.filter(i=>i.status===id).length})</button>)}</div>
    {(query||album)&&<button className="link" onClick={()=>{search('');filter('')}}>Hapus filter media</button>}
    {!shown.length&&<p className="panel">Belum ada foto di bagian ini.</p>}
    <div className="media-grid">{shown.map(i=><article key={i.id}>
     <img src={i.src} alt={i.title}/><h3>{i.title}</h3>
     <small>{i.album} · {i.author} · {i.area}</small>
     {i.note&&<p>Alasan pengurus — {i.note}</p>}
     {admin&&tab==='pending'&&(reject===i.id?<form onSubmit={e=>{
      e.preventDefault()
      commit({type:'rejected',id:i.id,note:e.currentTarget.elements.note.value},'Foto ditolak dan alasan tersimpan.')
     }}><label>Alasan penolakan<input name="note" required maxLength={160}/></label>
      <button className="primary">Konfirmasi tolak</button><button onClick={()=>setReject(null)} type="button">Batal</button></form>:<>
      <button className="primary" onClick={()=>commit({type:'approved',id:i.id},'Foto masuk galeri di tab ini.')}>Setujui</button>
      <button className="link" onClick={()=>setReject(i.id)}>Tolak</button></>)}
     {admin&&tab==='approved'&&<button className="link" onClick={()=>commit({type:'feature',id:i.id},'Pilihan beranda diperbarui.')}>{i.featured?'Lepas dari beranda':'Jadikan foto utama'}</button>}
     {admin&&tab==='approved'&&<button className="link" onClick={()=>{if(commit({type:'review',id:i.id},'Foto ditarik dari galeri untuk ditinjau kembali.'))change('pending')}}>Tinjau ulang</button>}
    </article>)}</div>
   </div>
  </div>
  <VideoPreview/>
 </section>
}
