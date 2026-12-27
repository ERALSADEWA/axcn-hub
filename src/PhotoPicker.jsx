import React,{useEffect,useRef,useState} from 'react'
import {preparePhoto} from './photo.js'

export default function PhotoPicker({busy,file,onFile}){
 const input=useRef(null)
 const [reading,setReading]=useState(false)
 const [error,fail]=useState('')
 const [original,measure]=useState(0)
 const [url,show]=useState('')
 useEffect(()=>{
  if(!file){show('');return}
  const src=URL.createObjectURL(file)
  show(src)
  return ()=>URL.revokeObjectURL(src)
 },[file])
 async function select(e){
  const source=e.target.files[0]
  fail('');onFile(null)
  if(!source)return
  setReading(true)
  measure(source.size)
  try{onFile(await preparePhoto(source))}
  catch(err){fail(err.message);input.current&&(input.current.value='')}
  finally{setReading(false)}
 }
 return <div className="photo-picker">
  <label>JPEG, PNG atau WebP hingga 16 MB
   <input ref={input} type="file" name="image" required disabled={busy||reading}
    accept="image/jpeg,image/png,image/webp" onChange={select}/>
  </label>
  {reading&&<small role="status">Menyiapkan pratinjau…</small>}
  {error&&<p role="alert">{error}</p>}
  {url&&file&&<figure>
   <img src={url} alt="Pratinjau foto setelah kompresi"/>
   <figcaption>{Math.ceil(original/1024)} KB → {Math.ceil(file.size/1024)} KB · {file.type.split('/')[1].toUpperCase()}</figcaption>
   <button className="link" type="button" disabled={busy} onClick={()=>{input.current.value='';onFile(null)}}>Batalkan pilihan</button>
  </figure>}
 </div>
}
