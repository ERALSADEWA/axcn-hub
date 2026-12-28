import React,{useEffect,useRef,useState} from 'react'
import PhotoPicker from './PhotoPicker.jsx'
import {mediaRequest,uploadGoogle} from './googleUpload.js'
import './styles/google-media.css'

const labels={drive:'Google Drive',youtube:'YouTube'}
const names={private:'Privat',unlisted:'Tidak publik',public:'Publik'}
function Upload({grant,reload,expire,onBusy}){
 const video=grant.service==='youtube'
 const [file,choose]=useState(null)
 const [busy,wait]=useState(false)
 const [error,fail]=useState('')
 const [notice,tell]=useState('')
 const [percent,progress]=useState(0)
 const [version,reset]=useState(0)
 const controller=useRef(null)
 useEffect(()=>()=>controller.current?.abort(),[])
 function selectVideo(e){
  const f=e.target.files[0]
  choose(null);fail('');tell('')
  if(!f)return
  if(!['video/mp4','video/webm','video/quicktime'].includes(f.type)||!f.size||f.size>128*1024*1024){
   fail('Pilih MP4, MOV atau WebM hingga 128 MB.')
   e.target.value=''
   return
  }
  choose(f)
 }
 async function submit(e){
  e.preventDefault()
  if(!file||busy)return
  const fields=new FormData(e.currentTarget)
  const metadata={service:grant.service,destination:grant.destination,title:fields.get('title'),consent:fields.has('consent')}
  if(video)Object.assign(metadata,{description:fields.get('description'),visibility:fields.get('visibility'),kids:fields.get('kids')==='yes'})
  controller.current=new AbortController()
  wait(true);onBusy(true);fail('');tell('');progress(0)
  try{
   const result=await uploadGoogle(file,metadata,progress,controller.current.signal)
   tell(video?'Video diterima YouTube. Privasi saat unggah: '+(names[result.visibility]??'Periksa YouTube Studio')+'. Pemrosesan bisa memerlukan waktu.':'Foto tersimpan di folder privat Drive.')
   reset(n=>n+1);choose(null);reload()
  }catch(err){
   if(err.status===401)return expire()
   fail(err.name==='AbortError'?'Pengiriman dihentikan. Periksa riwayat sebelum mengulang.':err.message)
  }finally{wait(false);onBusy(false)}
 }
 return <form key={version} onSubmit={submit}>
  <fieldset disabled={busy}>
   <legend>{video?'Kirim video ke YouTube':'Simpan foto ke Google Drive'}</legend>
   <p>Tujuan · {grant.label}</p>
   {video?<label>Video MP4, MOV atau WebM hingga 128 MB
    <input type="file" required accept="video/mp4,video/quicktime,video/webm" onChange={selectVideo}/>
   </label>:<PhotoPicker busy={busy} file={file} onFile={choose}/>}
   <label>{video?'Judul video':'Nama foto'}<input name="title" required maxLength={100} placeholder="Kopdar AXCN Banten"/></label>
   {video&&<>
    <label>Deskripsi video<textarea name="description" rows={3} maxLength={5000}/></label>
    <label>Siapa yang boleh menonton?
     <select name="visibility" defaultValue="private">
      <option value="private">Privat · hanya yang diberi akses</option>
      <option value="unlisted">Tidak publik · siapa pun dengan tautan</option>
      <option value="public">Publik · semua orang</option>
     </select>
    </label>
    <label>Apakah video dibuat khusus untuk anak?
     <select name="kids" defaultValue="" required><option value="">Pilih satu</option><option value="yes">Ya</option><option value="no">Tidak</option></select>
    </label>
    <p>YouTube dapat membatasi video menjadi privat. Periksa hasil di YouTube Studio sebelum berbagi.</p>
    <p>Dengan mengunggah, Anda menyetujui <a href="https://www.youtube.com/t/terms" target="_blank" rel="noreferrer">Ketentuan YouTube</a> dan <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Kebijakan Privasi Google</a>.</p>
   </>}
   <label className="google-consent"><input type="checkbox" name="consent" required/>Saya punya izin untuk mengunggah berkas ini ke {labels[grant.service]}.</label>
   <button className="primary" disabled={!file}>{busy?'Mengirim…':video?'Unggah ke YouTube':'Simpan ke Drive'}</button>
  </fieldset>
  {busy&&<div role="status"><progress value={percent} max="100"/> {percent}% · Tetap di halaman ini.
   <button type="button" onClick={()=>controller.current.abort()}>Hentikan</button></div>}
  {error&&<p role="alert">{error}</p>}
  {notice&&<p role="status">{notice}</p>}
 </form>
}
export default function GoogleMedia({expire}){
 const [data,set]=useState(null)
 const [error,fail]=useState('')
 const [service,pick]=useState('drive')
 const [busy,wait]=useState(false)
 const [version,refresh]=useState(0)
 const [returned]=useState(()=>globalThis.location&&new URLSearchParams(location.search).get('googleMedia'))
 const reload=()=>refresh(n=>n+1)
 useEffect(()=>{
  let active=true
  fail('')
  mediaRequest().then(result=>{if(active)set(result)}).catch(e=>{
   if(!active)return
   if(e.status===401)return expire()
   fail(e.status===404?'Layanan media belum dipasang di server.':e.message)
  })
  return ()=>{active=false}
 },[version])
 async function connect(){
  fail('');wait(true)
  try{
   const {url}=await mediaRequest({action:'connect',service})
   if(new URL(url).origin!=='https://accounts.google.com')throw Error('Alamat Google tidak cocok.')
   location.assign(url)
  }catch(e){fail(e.message);wait(false)}
 }
 const grant=data?.connected?.find(g=>g.service===service)
 return <article className="google-media">
  <h2>Arsip komunitas</h2>
  {error&&<p role="alert">{error} <button className="link" onClick={reload}>Cek lagi</button></p>}
  {!error&&!data&&<p role="status">Memeriksa koneksi Google…</p>}
  {data&&!data.enabled&&<p>Akses Google belum diaktifkan untuk akun ini.</p>}
  {data?.enabled&&<>
   {returned==='failed'&&<p role="alert">Belum terhubung. Periksa akun, channel, dan izin Google.</p>}
   {returned==='connected'&&<p role="status">Izin Google diterima. Periksa tujuan sebelum mengunggah.</p>}
   <div className="google-options">{Object.keys(labels).map(s=><button key={s} aria-pressed={service===s} disabled={busy}
    onClick={()=>pick(s)}>{s==='drive'?'Foto ke Drive':'Video ke YouTube'}</button>)}</div>
   {!data.configured[service]?<p>Tujuan {labels[service]} belum diatur.</p>:<>
    {grant&&<Upload key={service} grant={grant} expire={expire} reload={reload} onBusy={wait}/>}
    {data.canConnect&&<button className="link" disabled={busy} onClick={connect}>{grant?'Hubungkan ulang':'Hubungkan'} {labels[service]}</button>}
    {!grant&&!data.canConnect&&<p>Superadmin perlu menyambungkan {labels[service]} terlebih dahulu.</p>}
    {data.canConnect&&grant&&service==='drive'&&<a target="_blank" rel="noreferrer" href={'https://drive.google.com/drive/folders/'+grant.destination}>Buka folder privat ↗</a>}
   </>}
   <h3>Unggahan saya dalam 30 hari terakhir</h3>
   {data.files.length===0&&<p>Belum ada unggahan yang selesai.</p>}
   {data.files.map(f=><p key={f.service+f.fileId}><a target="_blank" rel="noreferrer"
    href={f.service==='youtube'?'https://youtu.be/'+f.fileId:'https://drive.google.com/file/d/'+f.fileId+'/view'}>{f.title} ↗</a>
    <small>{labels[f.service]} · {names[f.visibility]} saat unggah</small></p>)}
  </>}
 </article>
}
