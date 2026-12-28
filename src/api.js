import {handle,seed} from '../demo.js'
import {api} from './online.js'
export const online=import.meta.env?.MODE==='online'
export const offline=globalThis.location?.protocol==='file:' || globalThis.AXCN_OFFLINE===true
export const trial=import.meta.env?.MODE==='trial'
const samples=trial?seed():null
const temporary=new Map()
let memoryOnly=false
export function readSetting(key){
 if(!trial&&!memoryOnly)try{return localStorage.getItem(key)}catch{memoryOnly=true}
 return temporary.get(key)??null
}
export function writeSetting(key,value){
 temporary.set(key,value)
 if(!trial&&!memoryOnly)try{localStorage.setItem(key,value)}catch{memoryOnly=true}
}
export async function request(role,path,data){
 if(trial)return handle(samples,role,data===undefined?'GET':'POST',path,data)
 if(online){
  if(role==='guest'&&data===undefined){
   if(path==='profile')return null
   if(path==='members')return []
  }
  return api(path,data)
 }
 const method=data?'POST':'GET'
 if(offline){
  let db
  try{db=JSON.parse(readSetting('axcn.v1'))}catch{db=null}
  if(!db?.events?.length||!db.members||!db.posts||!db.registrations)db=seed()
  const result=handle(db,role,method,path,data)
  if(data)writeSetting('axcn.v1',JSON.stringify(db))
  return result
 }
 const headers={'x-demo-role':role}
 const url='/api/'+path
 const res=data
  ? await fetch(url,{method: "POST",headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(data)})
  : await fetch(url,{method: "GET",headers})
 const result=await res.json()
 if(!res.ok)throw Error(result.error)
 return result
}
