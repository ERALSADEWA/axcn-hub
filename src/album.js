// Daftar publik disetujui 27 Desember 2026. Berkas baru tetap privat.
export const milestones = [
 [28,'Deklarasi AXCN Banten'],[31,'Ulang tahun pertama'],[311,'Ulang tahun kedua'],
 [32,'Ulang tahun ketiga'],[321,'Ulang tahun keempat']
]
export const archive = [
 ...milestones.map(([id,title])=>[id,title,id===28?'Deklarasi':'Anniversary']),
 [40,'Kopdar regional Banten','Kopdar'],[36,'Kopdar anggota','Kopdar'],[34,'Kopdar religi','Kopdar'],
 [37,'Kopsan gabungan','Kopsan'],[38,'Kopi santai bersama anggota','Kopsan'],
 [322,'Santunan anak yatim','Sosial'],[35,'Halalbihalal','Sosial'],[33,'Ulang tahun AXSI Tangerang Raya','Silaturahmi']
]
export const publicIds=archive.map(([id])=>id)
export const siteURL='https://axcn-banten-web.vercel.app'
export function albumURLs(base=''){
 return Object.fromEntries(publicIds.map(id=>[id,base+'/album/'+id+'.jpg']))
}
