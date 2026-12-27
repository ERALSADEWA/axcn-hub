export function youtubeId(input){
 let url
 try{url=new URL(input.trim())}catch{return null}
 if(url.protocol!=='https:'||url.username||url.password||url.port)return null
 const parts=url.pathname.split('/')
 let id
 if(url.hostname==='youtu.be'&&parts.length===2)id=parts[1]
 else if(['youtube.com','www.youtube.com','m.youtube.com'].includes(url.hostname)){
  if(url.pathname==='/watch')id=url.searchParams.get('v')
  else if(parts.length===3&&['shorts','embed','live'].includes(parts[1]))id=parts[2]
 }
 return /^[\w-]{11}$/.test(id||'')?id:null
}
