import {siteURL} from './album.js'

export function eventHash(id,portal=false){
 return (portal?'#acara/':'#agenda/')+encodeURIComponent(id)
}
export function readRoute(hash){
 const match=/^#(acara|agenda)(?:\/(.+))?$/.exec(hash)
 let id=''
 if(match?.[2]){
  try{id=decodeURIComponent(match[2])}catch{/* keep generic agenda on malformed links */}
 }
 return {portal:hash==='#portal'||match?.[1]==='acara',events:match?.[1]==='acara',id}
}
export function eventURL(id){
 return siteURL+'/'+eventHash(id)
}
export function eventTime(event){
 const clock=/^([01]?\d|2[0-3])[.:]([0-5]\d)$/.exec(event.time)
 if(!clock||!/^\d{4}-\d{2}-\d{2}$/.test(event.date))return null
 const date=new Date(event.date+'T'+clock[1].padStart(2,'0')+':'+clock[2]+':00+07:00')
 if(!Number.isFinite(date.getTime()))return null
 const day=new Date(date.getTime()+7*3600000).toISOString().slice(0,10)
 return day===event.date?date:null
}
function stamp(date){
 return date.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z')
}
function escapeText(value){
 return String(value).replace(/[\\,;]/g,c=>'\\'+c).replace(/\r\n|\r|\n/g,'\\n')
}
function fold(line){
 let size=0,output=''
 const encoder=new TextEncoder()
 for(const c of line){
  const bytes=encoder.encode(c).length
  if(size+bytes>75){output+='\r\n ';size=1}
  size+=bytes
  output+=c
 }
 return output
}
export function eventCalendar(event,now=new Date()){
 const time=eventTime(event)
 if(!time)throw Error('Tanggal atau jam acara belum valid.')
 return [
  'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//AXCN Banten//Agenda//ID','BEGIN:VEVENT',
  'UID:'+encodeURIComponent(event.id)+'@axcn-banten-web.vercel.app',
  'DTSTAMP:'+stamp(now),'DTSTART:'+stamp(time),
  'SUMMARY:'+escapeText('[Simulasi AXCN] '+event.name),
  'LOCATION:'+escapeText(event.place),'URL:'+eventURL(event.id),
  'DESCRIPTION:Agenda simulasi. Pendaftaran dilakukan melalui portal AXCN.',
  'END:VEVENT','END:VCALENDAR',''
 ].map(fold).join('\r\n')
}
