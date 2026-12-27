export function feedResults(posts,filter,query){
 const word=query.trim().toLowerCase()
 return posts.filter(p=>(filter==='Semua'||p.tag===filter)&&
   [p.title,p.body,p.author,p.tag].some(value=>value?.toLowerCase().includes(word)))
}
export function upcoming(events,now=new Date()){
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jakarta'}).format(now)
 return events.filter(e=>e.date>=today).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))
}
export function refreshPaths(path){
 if(['posts','comments','likes'].includes(path))return ['posts']
 if(path==='registrations')return ['events']
 return ['members','accounts']
}
