import React from 'react'

export default function DateBlock({event}){
 const d=new Date(event.date+'T12:00:00')
 return <time dateTime={event.date}>{d.getDate()}<small>{d.toLocaleString('id-ID',{month:'short'})}</small></time>
}
