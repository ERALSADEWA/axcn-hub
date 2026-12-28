import React,{useState} from 'react'
import {online,offline,trial} from './api.js'
import {areas} from '../demo.js'
export default function Editor({member,role,save,me,initialOpen=false}){
 const [open,setOpen]=useState(initialOpen)
 if(!['admin','korwil'].includes(role))return null
 return <><button className="link" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?'Batal':member?'+ Tambah anggota':'+ Tulis kabar'}</button>
 {open&&<form className="panel editor" onSubmit={async e=>{e.preventDefault();if(await save(member?'members':'posts',Object.fromEntries(new FormData(e.currentTarget))))setOpen(false)}}>
 {member?<><label>Nama lengkap<input name="name" required maxLength="80"/></label><label>Wilayah<select name="area">{(role==='admin'?areas:[me.area]).map(a=><option key={a}>{a}</option>)}</select></label><label>Mobil<select name="car"><option>Avanza</option><option>Xenia</option>{(online||offline||trial)&&<option>Ertiga</option>}</select></label></>:<><label>Judul<input name="title" required maxLength="80"/></label><label>Isi pengumuman<textarea name="body" required maxLength="800"/></label></>}
 <button className="primary">{member?'Simpan anggota':'Terbitkan'}</button></form>}</>
}
