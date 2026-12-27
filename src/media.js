// Simulasi dalam satu tab. Tidak mengirim gambar atau keputusan ke server.
export function emptyMedia(){
 return {albums:['Kopdar','Kopsan','Anniversary','Sosial'],items:[]}
}
let current=emptyMedia()
export function getMedia(){return current}
export function submitMedia(actor,action){
 current=updateMedia(current,actor,action)
 return current
}
function requireValue(ok,message){
 if(!ok)throw Error(message)
}
export function updateMedia(state,actor,action){
 requireValue(actor?.login&&actor.role!=='guest','Masuk terlebih dahulu.')
 const admin=actor.role==='admin'
 const title=action.title?.trim()
 if(action.type==='submit'){
  requireValue(title&&title.length<=80&&state.albums.includes(action.album),'Periksa judul dan album.')
  requireValue(/^data:image\/(jpeg|webp);base64,/.test(action.src),'Foto tidak valid.')
  requireValue(!state.items.some(i=>i.src===action.src&&i.status!=='rejected'),'Foto sudah diajukan.')
  const item={id:state.items.length+1,title,album:action.album,src:action.src,owner:actor.login,
   author:actor.name,area:actor.area,status:'pending',featured:false}
  return {...state,items:[item,...state.items]}
 }
 requireValue(admin,'Hanya Superadmin yang bisa mengelola album dan meninjau foto.')
 if(action.type==='album'){
  requireValue(title&&title.length<=48,'Isi nama album.')
  requireValue(![...state.albums,'Semua','Identitas','Deklarasi','Silaturahmi'].some(a=>a.toLowerCase()===title.toLowerCase()),'Nama album sudah digunakan.')
  return {...state,albums:[...state.albums,title]}
 }
 const item=state.items.find(i=>i.id===action.id)
 requireValue(item,'Foto tidak ditemukan.')
 if(action.type==='review'){
  requireValue(item.status==='approved','Hanya foto yang disetujui bisa ditinjau ulang.')
  return {...state,items:state.items.map(i=>i===item?{...i,featured:false,status:'pending',note:''}:i)}
 }
 if(action.type==='feature'){
  requireValue(item.status==='approved','Setujui foto terlebih dahulu.')
  return {...state,items:state.items.map(i=>({...i,featured:i.id===item.id&&!item.featured}))}
 }
 requireValue(['approved','rejected'].includes(action.type)&&item.status==='pending','Foto sudah ditinjau.')
 const note=action.note?.trim()||''
 requireValue(action.type!=='rejected'||(note&&note.length<=160),'Tuliskan alasan penolakan.')
 return {...state,items:state.items.map(i=>i===item?{...item,status:action.type,note}:i)}
}
export function galleryItems(state){
 return state.items.filter(i=>i.status==='approved').map(({id,title,src,album,featured})=>({id,title,src,album,featured}))
}
