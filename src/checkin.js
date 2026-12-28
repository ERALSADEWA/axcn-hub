import QRCode from './vendor/qr/index.js'

export async function locate(){
 if(!navigator.geolocation)throw Error('Lokasi tidak tersedia. Buka portal lewat HTTPS di perangkat dengan GPS.')
 const p=await new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,
  e=>reject(Error(e.code===1?'Izinkan akses lokasi untuk absensi ini.':'Lokasi belum terbaca. Coba lagi di tempat terbuka.')),
  {enableHighAccuracy:true,maximumAge:0,timeout:15000}))
 const {latitude:lat,longitude:lng,accuracy}=p.coords
 if(accuracy>50)throw Error('Akurasi lokasi '+Math.ceil(accuracy)+' m. Coba lagi hingga akurasi 50 m atau lebih baik.')
 return {lat,lng,accuracy,timestamp:p.timestamp}
}
export const qrPath=code=>qrImage(code).path
export function qrImage(code){
 const qr=new QRCode(0,0)
 qr.addData(code)
 qr.make()
 const path=qr.modules.map((row,y)=>row.map((dark,x)=>dark?'M'+(4+x)+' '+(4+y)+'h1v1h-1z':'').join('')).join('')
 return {path,size:qr.modules.length+8}
}
