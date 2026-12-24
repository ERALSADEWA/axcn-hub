// Koneksi melalui origin frontend. Hanya rute yang dipakai portal uji.
const methods={
 profile:['GET'], 'unlinked-members':['GET'], register:['POST'], members:['GET','POST'], events:['GET'], posts:['GET','POST'],
 login:['POST'], logout:['POST'], likes:['POST'], comments:['POST'], registrations:['POST'], upload:['POST']
}
export async function api(path,data){
 const method=data===undefined?'GET':'POST'
 if(!Object.hasOwn(methods,path)||!methods[path].includes(method))throw Error('Rute tidak tersedia.')
 const form=data instanceof FormData
 const response=await fetch('/api/'+path,{
  method,credentials:'same-origin',cache:'no-store',
  headers:form||method==='GET'?{}:{'Content-Type':'application/json'},
  body:form?data:JSON.stringify(data)
 })
 const result=await response.json().catch(()=>null)
 if(!response.ok||!result){
  const message=response.status===413?'Gambar terlalu besar.':result?.error||'API belum dapat diakses. Coba lagi.'
  throw Object.assign(Error(message),{status:response.status})
 }
 return result
}
export async function account(){
 const profile=await api('profile')
 if(!['member','korwil','admin'].includes(profile.role))throw Error('Peran akun tidak dikenali.')
 return profile
}
export async function uploadPhoto(file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||!file.size||file.size>4*1024*1024)
  throw Error('Pilih JPEG, PNG atau WebP hingga 4 MB.')
 const body=new FormData()
 body.set('image',file)
 const {url}=await api('upload',body)
 if(new URL(url).origin!=='https://res.cloudinary.com')throw Error('Tautan foto tidak dikenali.')
 return url
}

export async function unlinkedMembers(){
 const rows=await api('unlinked-members')
 if(!Array.isArray(rows)||rows.some(row=>!['id','name','area','car'].every(k=>typeof row?.[k]==='string'&&row[k].trim()))||
    new Set(rows.map(row=>row.id)).size!==rows.length)throw Error('Daftar anggota tidak valid. Hubungi pengurus.')
 return rows
}
