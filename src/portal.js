export function feedResults(posts,filter,query){
 const word=query.trim().toLowerCase()
 return posts.filter(p=>(filter==='Semua'||p.tag===filter)&&
   [p.title,p.body,p.author,p.tag].some(value=>value?.toLowerCase().includes(word)))
}
export function upcoming(events,now=new Date()){
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jakarta'}).format(now)
 return events.filter(e=>!e.cancelled&&e.date>=today).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))
}
export function refreshPaths(path){
 if(['posts','comments','likes'].includes(path))return ['posts']
 if(path==='events'||path==='registrations')return ['events']
 if(path==='member-reviews')return ['members']
 return ['members','accounts']
}

export function areaSummary(members,areas,role,ownArea){
 const scope=role==='admin'?areas:role==='korwil'?areas.filter(a=>a===ownArea):[]
 return scope.map(area=>{
  const group=members.filter(member=>member.area===area)
  const ertiga=group.filter(m=>m.car==='Ertiga').length
  return {area,total:group.length,...(ertiga?{ertiga}:{}),avanza:group.filter(m=>m.car==='Avanza').length,xenia:group.filter(m=>m.car==='Xenia').length}
 })
}
