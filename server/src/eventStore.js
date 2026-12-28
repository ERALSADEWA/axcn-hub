import {randomUUID} from 'node:crypto'
import {eventInput,collectAnswers,controlEvent,attendance,describeEvent,canHost,todayWIB,requireEvent} from './eventRules.js'
import {validatePassengers} from './logic.js'

function unpack(r){
 return {id:r.id,name:r.name,date:r.date,time:r.time,type:r.type,place:r.place,required:!!r.required,extra:!!r.extra,
  owner:r.owner,profileFields:JSON.parse(r.profile_fields),questions:JSON.parse(r.questions),method:r.method,center:JSON.parse(r.center),
  open:!!r.is_open,until:r.qr_until,code:r.qr_code}
}

export function eventStore(query){
 async function get(id){
  requireEvent(typeof id==='string'&&id.length<=100,'Periksa kegiatan.')
  const [row]=await query('SELECT * FROM events WHERE id=?',[id])
  requireEvent(row,'Kegiatan tidak ditemukan.',404)
  return unpack(row)
 }
 return {
  async list(actor){
   const rows=await query(`SELECT e.*,count(r.account_id) AS total,count(r.attended_at) AS present,
    max(CASE WHEN r.account_id=? THEN 1 ELSE 0 END) AS joined,
    max(CASE WHEN r.account_id=? THEN r.attended_at END) AS mine
    FROM events e LEFT JOIN registrations r ON r.event_id=e.id GROUP BY e.id ORDER BY e.date,e.time`,
    [actor?.id??null,actor?.id??null])
   return rows.map(r=>describeEvent(unpack(r),actor,r.joined?{attendedAt:r.mine}:null,r.total,r.present))
  },
  async join(actor,input){
   const e=await get(input.id)
   requireEvent(e.date>=todayWIB(),'Pendaftaran sudah ditutup.')
   const answers=collectAnswers(e,input)
   const passengers=e.extra?validatePassengers(input.passengers):null
   requireEvent(!e.extra||passengers!==null,'Isi jumlah penumpang 0–6.')
   const result=await query(`INSERT INTO registrations(event_id,account_id,car,passengers,answers)
    VALUES(?,?,?,?,?) ON CONFLICT(event_id,account_id) DO NOTHING RETURNING event_id`,
    [e.id,actor.id,actor.car,passengers,JSON.stringify(answers)])
   return result.length?{ok:true}:{exists:true}
  },
  async action(actor,input){
   const {action}=input
   if(action==='create'){
    requireEvent(['admin','korwil'].includes(actor.role),'Hanya pengurus yang dapat membuat kegiatan.',403)
    const e=eventInput(input)
    const id=randomUUID()
    await query(`INSERT INTO events(id,name,type,date,time,place,required,owner,questions,method,center,profile_fields)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`,[id,e.name,e.type,e.date,e.time,e.place,Number(e.required),actor.id,
     JSON.stringify(e.questions),e.method,e.center?JSON.stringify(e.center):null,JSON.stringify(e.profileFields)])
    return {ok:true,id}
   }
   const e=await get(input.id)
   if(action==='attend'){
    const [r]=await query('SELECT attended_at FROM registrations WHERE event_id=? AND account_id=?',[e.id,actor.id])
    requireEvent(r,'Daftar lebih dulu untuk mengisi absensi.',403)
    if(r.attended_at)return {exists:true}
    const at=attendance(e,input)
    const result=await query(`UPDATE registrations SET attended_at=?
      WHERE event_id=? AND account_id=? AND attended_at IS NULL AND EXISTS (
       SELECT 1 FROM events WHERE id=? AND is_open=1 AND date=date('now','+7 hours')
       AND (method='gps' OR (qr_code=? AND qr_until>unixepoch()*1000))
      ) RETURNING attended_at`,[at,e.id,actor.id,e.id,e.code])
    requireEvent(result.length,'Status absensi berubah. Muat ulang kegiatan.',409)
    return {ok:true}
   }
   requireEvent(canHost(e,actor),'Hanya panitia kegiatan ini yang bisa melihat peserta.',403)
   if(action==='roster'){
    return query(`SELECT m.name,m.area,${e.profileFields.includes('email')?'a.email,':''}
      ${e.profileFields.includes('login')?'a.login,':''}coalesce(r.car,m.car) AS car,r.passengers,
      r.answers,r.attended_at AS attendedAt FROM registrations r JOIN accounts a ON a.id=r.account_id
      JOIN members m ON m.id=a.member_id WHERE r.event_id=? ORDER BY m.name`,[e.id])
     .then(rows=>rows.map(r=>({...r,answers:JSON.parse(r.answers)})))
   }
   const state=controlEvent(e,actor,action)
   await query('UPDATE events SET is_open=?,qr_code=?,qr_until=? WHERE id=?',
    [Number(state.open),state.code,state.until,e.id])
   return {ok:true}
  }
 }
}
