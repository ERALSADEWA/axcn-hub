import {areas} from '../demo.js'

export const reviewLabels={
 pending:'Menunggu',correction:'Perlu koreksi',verified:'Terverifikasi',missing:'Tanpa formulir'
}

export function hasDetail(member,role,ownArea){
 return role==='admin'||(role==='korwil'&&areas.includes(ownArea)&&member.area===ownArea)
}

const collator=new Intl.Collator('id',{sensitivity:'base',numeric:true})
const clean=text=>text.trim().toLowerCase().replace(/\s+/g,' ')

export function directoryRows(members,role,ownArea,{q='',area='',car='',order='',status=''}={}){
 const needle=clean(q)
 const counts={pending:0,correction:0,verified:0,missing:0}
 const rows=[]
 for(const [index,member] of members.entries()){
  if((area&&area!==member.area)||(car&&car!==member.car))continue
  const allowed=hasDetail(member,role,ownArea)
  const intake=allowed&&member.intake?.consent===true?member.intake:null
  const fields=[member.name,member.area,member.car,intake?.membershipNumber,intake?.email]
  if(needle&&!fields.some(value=>typeof value==='string'&&clean(value).includes(needle)))continue
  const state=allowed?(intake?member.review?.status||'pending':'missing'):null
  if(Object.hasOwn(counts,state))counts[state]++
  if(status&&status!==state)continue
  rows.push({index,member,state})
 }
 if(order){
  rows.sort(({member:a},{member:b})=>{
   const names=collator.compare(a.name,b.name)
   if(order==='area')return collator.compare(a.area,b.area)||names
   return order==='desc'?-names:names
  })
 }
 return {rows,counts}
}
