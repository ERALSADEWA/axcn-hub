import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {eventStore} from '../src/eventStore.js'
import {attendance,eventInput,meters,todayWIB} from '../src/eventRules.js'
const admin={id:'a',role:'admin',car:'Avanza'}
const owner={id:'k',role:'korwil',car:'Avanza'}
const other={...owner,id:'o'}
const member={id:'m',role:'member',car:'Xenia'}
const center={lat:-6.2,lng:106.7}
const draft={action:'create',name:'Uji agenda',place:'Banten',date:todayWIB(),time:'10:00',type:'Kopdar',method:'qr',questions:[]}
function setup(t){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 for(const migration of ['001_init','002_seed','004_token_version','006_events']){
  db.exec(readFileSync(new URL('../migrations/'+migration+'.sql',import.meta.url),'utf8'))
 }
 for(const [i,user] of [admin,member,owner,other].entries()){
  db.prepare('INSERT INTO accounts(id,member_id,login,email,password_hash,role) VALUES(?,?,?,?,?,?)')
   .run(user.id,String(i),user.id,user.id+'@example.com','dummy',user.role)
 }
 const query=async(sql,values=[])=>db.prepare(sql).all(...values)
 return {db,store:eventStore(query)}
}
test('Pendaftaran tanpa formulir memakai identitas dari sesi dan tetap unik',async t=>{
 const {store}=setup(t)
 await assert.rejects(store.action(member,draft),/pengurus/)
 const {id}=await store.action(owner,draft)
 const roster={id,action:'roster'}
 await store.join(member,{id,accountId:admin.id,car:'Palsu',answers:{q0:'abaikan'}})
 assert.deepEqual(await store.join(member,{id}),{exists:true})
 for(const actor of [member,other])await assert.rejects(store.action(actor,roster),/panitia/)
 for(const actor of [owner,admin]){
  const rows=await store.action(actor,roster)
  assert.equal(rows.length,1)
  assert.equal(rows[0].name,'Ayu Lestari')
  assert.equal(rows[0].car,'Xenia')
  assert.deepEqual(rows[0].answers,{})
  assert.equal(rows[0].attendedAt,null)
 }
 const live=(await store.list(member)).find(x=>x.id===id)
 assert.equal(live.count,1)
 assert.equal(live.registered,true)
 assert.equal(live.present,0)
 assert.equal(live.manage,false)
})
test('Jawaban wajib, jenis angka, pilihan dan teks opsional diperiksa ulang di server',async t=>{
 const {store}=setup(t)
 const questions=[{type:'number',label:'Penumpang',required:true},{type:'select',label:'Kaus',options:['S','M'],required:true},{type:'text',label:'Catatan'}]
 const {id}=await store.action(admin,{...draft,questions})
 for(const answers of [{},{q0:'-1',q1:'S'},{q0:'1',q1:'XL'},{q0:'1',q1:'S',q2:'a'.repeat(301)}]){
  await assert.rejects(store.join(member,{id,answers}))
 }
 await store.join(member,{id,answers:{q0:'0',q1:'S',q2:'  titip  '}})
 assert.deepEqual((await store.action(admin,{action:'roster',id}))[0].answers,{q0:'0',q1:'S',q2:'titip'})
 assert.doesNotMatch(JSON.stringify(await store.list(null)),/titip|Ayu Lestari/)
 assert.throws(()=>eventInput({...draft,questions:[{type:'text',label:'Nama'}]}))
 assert.throws(()=>eventInput({...draft,questions:[...questions,questions[0]]}))
 assert.throws(()=>eventInput({...draft,method:'gps',center:{lat:100,lng:0}}))
 assert.throws(()=>eventInput({...draft,date:'2031-02-31'}))
})
test('Hanya peserta terdaftar yang bisa absen dengan QR aktif. Rotasi membatalkan kode lama',async t=>{
 const {store}=setup(t)
 const {id}=await store.action(owner,draft)
 const open={id,action:'open'}
 await assert.rejects(store.action(other,open),/panitia/)
 await store.action(owner,open)
 const get=async actor=>(await store.list(actor)).find(x=>x.id===id)
 const {code,until}=await get(owner)
 assert.match(code,/^[0-9A-F]{10}$/)
 assert.throws(()=>attendance({open:true,...draft,code,until},{code},until))
 for(const actor of [null,member,other])assert.equal((await get(actor)).code,undefined)
 const proof={id,action:'attend',code}
 await assert.rejects(store.action(member,proof),/Daftar/)
 await store.join(member,{id})
 await store.action(owner,open)
 await assert.rejects(store.action(member,proof),/cocok/)
 proof.code=(await get(owner)).code
 await store.action(member,proof)
 assert.deepEqual(await store.action(member,proof),{exists:true})
 assert.equal((await get(admin)).present,1)
 assert.ok((await get(member)).attendedAt)
 assert.equal((await get(other)).attendedAt,null)
 await store.action(admin,{id,action:'close'})
 assert.equal((await get(owner)).open,false)
})
test('Lokasi maksimal 100 m, presisi dan waktu dibatasi, posisi anggota tidak disimpan',async t=>{
 const {store,db}=setup(t)
 const {id}=await store.action(admin,{...draft,method:'gps',center})
 await store.join(member,{id})
 const input={id,action:'attend',...center,accuracy:10,timestamp:Date.now()}
 await assert.rejects(store.action(member,input),/dibuka/)
 await store.action(admin,{id,action:'open'})
 const offset=m=>center.lat+m*180/(Math.PI*6371000)
 assert.ok(Math.abs(meters(center,{...center,lat:offset(100)})-100)<1e-6)
 for(const bad of [{lat:offset(101)},{accuracy:60},{accuracy:0},{timestamp:Date.now()-70000},{lng:undefined},{lat:null}]){
  await assert.rejects(store.action(member,{...input,...bad}))
 }
 await store.action(member,{...input,lat:offset(100)})
 const r=db.prepare('SELECT * FROM registrations WHERE event_id=?').get(id)
 assert.ok(r.attended_at)
 assert.equal(r.answers,'{}')
 assert.equal(r.lat,undefined)
 assert.equal((await store.list(member)).find(e=>e.id===id).center,undefined)
})
test('Penutupan, tanggal WIB dan lintas kegiatan',async t=>{
 const {store}=setup(t)
 const {id}=await store.action(admin,{...draft,date:'2099-11-11'})
 await assert.rejects(store.action(admin,{id,action:'open'}),/hari kegiatan/)
 assert.equal(todayWIB(Date.parse('2026-12-28T17:01:00Z')),'2026-12-29')
})
test('Hanya isian profil yang diminta masuk rekap, nilai kiriman peserta diabaikan',async t=>{
 const {store}=setup(t)
 for(const profileFields of [[],['login'],['email'],['login','email','password_hash']]){
  const {id}=await store.action(owner,{...draft,profileFields})
  await store.join(member,{id,email:'palsu',login:'palsu'})
  const [row]=await store.action(owner,{action:'roster',id})
  assert.equal(row.email,profileFields.includes('email')?'m@example.com':undefined)
  assert.equal(row.login,profileFields.includes('login')?'m':undefined)
  assert.equal(row.password_hash,undefined)
  assert.doesNotMatch(JSON.stringify(await store.list(null)),/example.com/)
 }
})
