const MB=1024*1024
export function fitPhoto(width,height,limit){
 if(!(width>0&&height>0)||width*height>50000000)throw Error('Pilih foto hingga 50 megapiksel.')
 const scale=Math.min(1,limit/Math.max(width,height))
 return [width,height].map(n=>Math.max(1,Math.round(n*scale)))
}
function encode(canvas,type,quality){
 return new Promise(resolve=>canvas.toBlob(resolve,type,quality))
}
export async function preparePhoto(file,browser=globalThis){
 if(!file?.size||file.size>16*MB||!['image/jpeg','image/png','image/webp'].includes(file.type))
  throw Error('Pilih foto JPEG, PNG atau WebP hingga 16 MB.')
 const url=URL.createObjectURL(file)
 const image=new browser.Image()
 const canvas=browser.document.createElement('canvas')
 try{
  image.src=url
  try{await image.decode()}catch{throw Error('Foto tidak bisa dibaca. Pilih file lain.')}
  const ctx=canvas.getContext('2d')
  if(!ctx)throw Error('Browser tidak bisa mengolah foto.')
  let best
  for(const [limit,quality] of [[1920,.84],[1600,.78],[1280,.72],[1024,.68]]){
   const [w,h]=fitPhoto(image.naturalWidth,image.naturalHeight,limit)
   canvas.width=w
   canvas.height=h
   ctx.drawImage(image,0,0,w,h)
   let blob=await encode(canvas,'image/webp',quality)
   if(blob?.type!=='image/webp'){
    ctx.globalCompositeOperation='destination-over'
    ctx.fillStyle='#fff'
    ctx.fillRect(0,0,w,h)
    blob=await encode(canvas,'image/jpeg',quality)
   }
   if(blob?.size&&(!best||blob.size<best.size))best=blob
   if(best?.size<=500*1024)break
  }
  if(!best||best.size>4*MB)throw Error('Hasil kompresi terlalu besar. Pilih foto lain.')
  return new File([best],best.type==='image/webp'?'axcn.webp':'axcn.jpg',{type:best.type})
 }finally{
  URL.revokeObjectURL(url)
  canvas.width=canvas.height=0
 }
}
