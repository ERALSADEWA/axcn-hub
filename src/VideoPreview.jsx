import React,{useState} from 'react'
import {youtubeId} from './video.js'

export default function VideoPreview(){
 const [id,play]=useState(null)
 const [error,fail]=useState(false)
 return <article className="video-preview">
  <h2>Pratinjau YouTube</h2>
  <p>Tempel tautan video kegiatan. Pemutar dimuat dari YouTube saat kamu menekan Pratinjau. Tautan tidak disimpan atau diterbitkan.</p>
  <form onSubmit={e=>{
   e.preventDefault()
   const value=youtubeId(e.currentTarget.elements.video.value)
   fail(!value);play(value)
  }}>
   <label>Tautan video<input name="video" type="url" required autoComplete="off" placeholder="https://youtu.be/…" onChange={()=>{play(null);fail(false)}}/></label>
   <button className="primary">Pratinjau</button>
  </form>
  {error&&<p role="alert">Gunakan tautan HTTPS video YouTube, Shorts, atau siaran langsung.</p>}
  {id&&<>
   <iframe key={id} title="Pratinjau YouTube AXCN" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"
     src={'https://www.youtube-nocookie.com/embed/'+id}/>
   <a target="_blank" rel="noreferrer" href={'https://youtu.be/'+id}>Buka di YouTube ↗</a>
   <button className="link" onClick={()=>play(null)}>Tutup pemutar</button>
  </>}
 </article>
}
