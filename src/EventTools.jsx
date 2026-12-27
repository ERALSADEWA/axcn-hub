import React,{useState} from 'react'
import {eventCalendar,eventTime,eventURL} from './eventLinks.js'

export default function EventTools({event}){
 const [status,show]=useState('')
 const url=eventURL(event.id)
 async function copy(){
  try{await navigator.clipboard.writeText(url);show('Tautan disalin.')}
  catch{show('manual')}
 }
 function download(){
  try{
   const file=new Blob([eventCalendar(event)],{type:'text/calendar;charset=utf-8'})
   const link=document.createElement('a')
   const href=URL.createObjectURL(file)
   link.href=href
   link.download='AXCN-'+event.date+'.ics'
   document.body.append(link)
   link.click()
   link.remove()
   setTimeout(()=>URL.revokeObjectURL(href),30000)
   show('Buka file .ics di aplikasi kalender. Pendaftaran tetap melalui portal.')
  }catch{show('Kalender belum dapat diunduh.')}
 }
 return <div className="event-tools">
  <div><button onClick={copy}>Salin tautan</button>
   {eventTime(event)&&<button onClick={download}>Unduh kalender</button>}
  </div>
  {status==='manual'?<label>Salin tautan ini<input readOnly value={url} onFocus={e=>e.target.select()}/></label>
   :status&&<small role="status">{status}</small>}
 </div>
}
