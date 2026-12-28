import {randomUUID} from 'node:crypto'
import {eventInput,collectAnswers,controlEvent,attendance,describeEvent,canHost,todayWIB,requireEvent,
 capacityOf,planChanges,correction,waitNumber} from './eventRules.js'
import {validatePassengers} from './logic.js'

function unpack(r){
 return {id:r.id,name:r.name,date:r.date,time:r.time,type:r.type,place:r.place,required:!!r.required,extra:!!r.extra,
  owner:r.owner,profileFields:JSON.parse(r.profile_fields),questions:JSON.parse(r.questions),method:r.method,center:JSON.parse(r.center),
  open:!!r.is_open,until:r.qr_until,code:r.qr_code,planning:r.capacity!==undefined,capacity:r.capacity,
  cancelled:!!r.cancelled,revision:r.revision}
}
const eventValues=e=>[e.name,e.type,e.date,e.time,e.place,Number(e.required),
 JSON.stringify(e.questions),e.method,e.center?JSON.stringify(e.center):null,JSON.stringify(e.profileFields)]
const seats=`(SELECT count(*) FROM registrations firstIn
 WHERE firstIn.event_id=registrations.event_id AND firstIn.rowid<=registrations.rowid)`
const confirmed=`AND EXISTS(SELECT 1 FROM events e WHERE e.id=registrations.event_id AND e.cancelled=0
 AND (e.capacity IS NULL OR ${seats}<=e.capacity))`
function changed(rows){
 requireEvent(rows.length,'Data berubah. Tekan Perbarui dan periksa lagi.',409)
 return {ok:true}
}

export function eventStore(query){
 async function get(id){
  requireEvent(typeof id==='string'&&id.length<=100,'Periksa kegiatan.')
  const [row]=await query('SELECT * FROM events WHERE id=?',[id])
  requireEvent(row,'Kegiatan tidak ditemukan.',404)
  return unpack(row)
 }
 async function participant(id,user){
  return (await query(`SELECT attended_at AS attendedAt,${seats} AS position
   FROM registrations WHERE event_id=? AND account_id=?`,[id,user]))[0]
 }
 return {
  async list(actor){
   const rows=await query(`WITH ordered AS (
     SELECT *,row_number() OVER(PARTITION BY event_id ORDER BY rowid) AS pos FROM registrations)
    SELECT e.*,count(r.account_id) AS total,count(r.attended_at) AS present,
    max(CASE WHEN r.account_id=? THEN r.pos ELSE 0 END) AS joined,
    max(CASE WHEN r.account_id=? THEN r.attended_at END) AS mine
    FROM events e LEFT JOIN ordered r ON r.event_id=e.id GROUP BY e.id ORDER BY e.date,e.time`,
    [actor?.id??null,actor?.id??null])
   return rows.map(r=>describeEvent(unpack(r),actor,r.joined?{attendedAt:r.mine,position:r.joined}:null,r.total,r.present))
  },
  async join(actor,input){
   const e=await get(input.id)
   requireEvent(!e.cancelled&&e.date>=todayWIB(),'Pendaftaran sudah ditutup.')
   requireEvent(!e.planning||(input.revision??0)===e.revision,'Kegiatan berubah. Perbarui daftar dan periksa kembali formulir.',409)
   const answers=collectAnswers(e,input)
   const passengers=e.extra?validatePassengers(input.passengers):null
   requireEvent(!e.extra||passengers!==null,'Isi jumlah penumpang 0–6.')
   const result=await query(`INSERT INTO registrations(event_id,account_id,car,passengers,answers)
    SELECT id,?,?,?,? FROM events WHERE id=? ${e.planning?'AND cancelled=0 AND revision=?':''}
    ON CONFLICT(event_id,account_id) DO NOTHING RETURNING event_id`,
    [actor.id,actor.car,passengers,JSON.stringify(answers),e.id,...(e.planning?[e.revision]:[])])
   if(!result.length){
    requireEvent(await participant(e.id,actor.id),'Acara berubah. Perbarui daftar.',409)
    return {exists:true}
   }
   return {ok:true}
  },
  async action(actor,input){
   const {action}=input
   if(action==='create'){
    requireEvent(['admin','korwil'].includes(actor.role),'Hanya pengurus yang dapat membuat kegiatan.',403)
    const e=eventInput(input)
    const id=randomUUID()
    const capacity=capacityOf(input.capacity)
    const limited=capacity!==null
    await query(`INSERT INTO events(id,owner,name,type,date,time,place,required,questions,method,center,profile_fields${limited?',capacity':''})
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?${limited?',?':''})`,[id,actor.id,...eventValues(e),...(limited?[capacity]:[])])
    return {ok:true,id}
   }
   const e=await get(input.id)
   requireEvent(!e.cancelled||action==='roster','Kegiatan sudah dibatalkan.')
   if(action==='leave'&&e.planning){
    return changed(await query(`DELETE FROM registrations WHERE event_id=? AND account_id=? AND attended_at IS NULL
      AND EXISTS(SELECT 1 FROM events WHERE id=? AND cancelled=0 AND date>=date('now','+7 hours')) RETURNING event_id`,
      [e.id,actor.id,e.id]))
   }
   if(action==='attend'){
    const r=await participant(e.id,actor.id)
    requireEvent(r,'Daftar lebih dulu untuk mengisi absensi.',403)
    requireEvent(!waitNumber(e.capacity,r.position),'Masih dalam daftar tunggu.',403)
    if(r.attendedAt)return {exists:true}
    const at=attendance(e,input)
    return changed(await query(`UPDATE registrations SET attended_at=?
      WHERE event_id=? AND account_id=? AND attended_at IS NULL ${e.planning?confirmed:''}
      AND EXISTS (SELECT 1 FROM events WHERE id=? AND is_open=1 AND date=date('now','+7 hours')
       AND (method='gps' OR (qr_code=? AND qr_until>unixepoch()*1000))) RETURNING attended_at`,[at,e.id,actor.id,e.id,e.code]))
   }
   requireEvent(canHost(e,actor),'Hanya panitia kegiatan ini yang bisa melihat peserta.',403)
   if(action==='roster'){
    const rows=await query(`SELECT m.name,m.area,${e.profileFields.includes('email')?'a.email,':''}
      ${e.profileFields.includes('login')?'a.login,':''}coalesce(r.car,m.car) AS car,r.passengers,
      ${e.planning?'r.account_id AS participant,r.correction_reason AS reason,':''}
      r.answers,r.attended_at AS attendedAt FROM registrations r JOIN accounts a ON a.id=r.account_id
      JOIN members m ON m.id=a.member_id WHERE r.event_id=? ORDER BY r.rowid`,[e.id])
    return rows.map((r,i)=>({...r,waiting:waitNumber(e.capacity,i+1),answers:JSON.parse(r.answers)}))
   }
   if(action==='correct'&&e.planning){
    requireEvent(typeof input.participant==='string','Pilih peserta.')
    const r=await participant(e.id,input.participant)
    const {reason,at}=correction(e,input,r,waitNumber(e.capacity,r?.position))
    return changed(await query(`UPDATE registrations SET attended_at=?,corrected_by=?,correction_reason=?
      WHERE event_id=? AND account_id=? AND attended_at IS ? ${confirmed}
      AND EXISTS (SELECT 1 FROM events WHERE id=? AND revision=?) RETURNING event_id`,
      [at,actor.id,reason,e.id,input.participant,input.previous,e.id,e.revision]))
   }
   if(e.planning&&['edit','cancel'].includes(action)){
    const [stats]=await query('SELECT count(*) total,count(attended_at) present FROM registrations WHERE event_id=?',[e.id])
    const patch=planChanges(e,input,stats.total,stats.present)
    const cancel=action==='cancel'
    const fields=cancel?'cancelled=1':'name=?,type=?,date=?,time=?,place=?,required=?,questions=?,method=?,center=?,profile_fields=?,capacity=?'
    return changed(await query(`UPDATE events SET ${fields},revision=revision+1,is_open=0,qr_code=NULL,qr_until=NULL
     WHERE id=? AND revision=? AND cancelled=0 AND (SELECT count(*) FROM registrations WHERE event_id=?)=?
     AND NOT EXISTS(SELECT 1 FROM registrations WHERE event_id=? AND attended_at IS NOT NULL) RETURNING id`,
     [...(cancel?[]:[...eventValues(patch),patch.capacity]),e.id,e.revision,e.id,stats.total,e.id]))
   }
   const renew=action==='renew'
   if(renew)requireEvent(e.planning&&e.open&&e.code&&e.code===input.previous,'Absensi berubah. Perbarui daftar.',409)
   const state=controlEvent(e,actor,renew?'open':action)
   return changed(await query(`UPDATE events SET is_open=?,qr_code=?,qr_until=? WHERE id=?
    ${e.planning?'AND cancelled=0 AND revision=?':''} ${renew?'AND is_open=1 AND qr_code=?':''} RETURNING id`,
    [Number(state.open),state.code,state.until,e.id,...(e.planning?[e.revision]:[]),...(renew?[e.code]:[])]))
  }
 }
}
