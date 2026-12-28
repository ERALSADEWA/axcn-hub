// Ini batas waktu tampilan untuk masa uji, bukan mekanisme otorisasi.
export const trialEnd = Date.parse('2027-01-11T00:00:00+07:00')
export function trialOpen(now=Date.now()){
 return import.meta.env?.VITE_AXCN_TRIAL!=='off' && now<trialEnd
}
export const trialRoles = [
 ['member','Anggota'],['korwil','Korwil'],['admin','Superadmin'],
 ['user-6','Korwil Serci · Rizki'],['user-7','Korwil Serci · Lia']
]
export function trialRole(hash){
 return trialRoles.find(([id])=>hash==='#'+id)?.[0]??null
}
