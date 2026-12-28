async function send(path,options={}){
 const res=await fetch('/api/'+path,{credentials:'same-origin',mode:'same-origin',redirect:'error',cache:'no-store',...options})
 const body=await res.json().catch(()=>null)
 if(!res.ok||!body)throw Object.assign(Error(body?.error||'Layanan unggah Google belum tersedia.'),{status:res.status})
 return body
}
export function mediaRequest(data){
 return send('google-media',!data?{}:{method:'POST',headers:{'Content-Type':'application/json','X-AXCN-Request':'portal'},body:JSON.stringify(data)})
}
export async function uploadGoogle(file,metadata,progress,signal){
 const {id,partSize}=await mediaRequest({...metadata,action:'start',mime:file.type,bytes:file.size})
 if(!id||partSize!==2097152)throw Error('Sesi unggah belum siap.')
 let offset=0
 while(offset<file.size){
  const end=Math.min(offset+partSize,file.size)
  const options={method:'POST',signal,body:file.slice(offset,end),headers:{
   'Content-Type':'application/octet-stream','X-AXCN-Request':'portal','X-Upload-ID':id,'X-Upload-Offset':String(offset)
  }}
  const part=await send('google-chunk',options)
  if(part.sent!==end)throw Error('Posisi unggahan berubah. Periksa riwayat dahulu.')
  offset=part.sent
  progress(Math.floor(100*offset/file.size))
  if(offset===file.size&&part.fileId)return part
 }
 throw Error('Hasil unggahan belum terkonfirmasi. Periksa riwayat dahulu.')
}
