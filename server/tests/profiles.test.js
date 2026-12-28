import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {sessionQuery, profileResponse} from '../src/profiles.js'
import {CAR_TYPES} from '../src/logic.js'

function setup(t) {
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  const migrate=name=>db.exec(readFileSync(new URL('../migrations/'+name+'.sql',import.meta.url),'utf8'))
  for(const name of ['001_init','002_seed','004_token_version'])migrate(name)
  db.exec("INSERT INTO accounts(id,member_id,login,email,password_hash,role) VALUES('test','0','existing','member@example.com','fixture','member')")
  return {db,migrate}
}

test('Migrasi profil mempertahankan anggota, urutan, relasi dan akses lama',t=>{
  const {db,migrate}=setup(t)
  const list=()=>db.prepare('SELECT rowid,id,name,area,car FROM members ORDER BY rowid').all()
  const old=list()
  const before=db.prepare(sessionQuery(false,false)).get('test')
  migrate('009_profiles')
  assert.deepEqual(list(),old)
  for(const enabled of [false,true])assert.deepEqual(db.prepare(sessionQuery(false,enabled)).get('test'),before)
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[])
  assert.equal(db.prepare('PRAGMA foreign_key_list(accounts)').get().table,'account_profiles')
  const insert=db.prepare("INSERT INTO members(id,name,area,car) VALUES(?, 'Contoh','Tangkab',?)")
  for(const car of CAR_TYPES)insert.run('example-'+car,car)
  assert.equal(list().find(x=>x.car==='Ertiga').area,'Tangkab')
  assert.throws(()=>insert.run('invalid',null))
  assert.throws(()=>insert.run('invalid','Tidak diketahui'))
})

test('Staf hanya masuk lewat backend baru, tanpa wilayah, mobil, direktori atau peserta',t=>{
  const {db,migrate}=setup(t)
  migrate('009_profiles')
  db.exec(`INSERT INTO account_profiles(id,name,kind) VALUES('staff-id','Pengelola','staff');
    INSERT INTO accounts(id,member_id,login,email,password_hash,role)
    VALUES('staff','staff-id','operator','staff@example.com','fixture','admin')`)
  const session=enabled=>db.prepare(sessionQuery(false,enabled)).get('staff')
  assert.equal(session(false),undefined)
  const actor=session(true)
  assert.equal(actor.kind,'staff')
  assert.equal(actor.area,null)
  assert.equal(actor.car,null)
  assert.equal(profileResponse({...actor,staffOnly:true}).staffOnly,true)
  assert.equal(db.prepare("SELECT count(*) AS n FROM members WHERE id='staff-id'").get().n,0)
  assert.throws(()=>db.exec("UPDATE account_profiles SET car='Xenia' WHERE kind='staff'"))
  assert.throws(()=>db.exec("INSERT INTO registrations(event_id,account_id) VALUES('tour','staff')"),/Peserta/)
  db.exec("INSERT INTO registrations(event_id,account_id) VALUES('tour','test')")
  db.exec("UPDATE accounts SET role='member' WHERE id='staff'")
  assert.equal(session(true),undefined)
})
