import {test} from 'node:test'
import assert from 'node:assert/strict'
import {handle,seed} from '../demo.js'
import {directoryRows} from '../src/memberDirectory.js'
import {refreshPaths} from '../src/portal.js'

test('Pencarian data formulir menghormati persetujuan dan wilayah meski menerima baris lengkap',()=>{
 const members=handle(seed(),'admin','GET','members')
 const search=(role,q)=>directoryRows(members,role,'Serci',{q}).rows.map(r=>r.member.name)
 assert.deepEqual(search('admin','  ax001@EXAMPLE.COM  '),['Raka Pradana'])
 assert.deepEqual(search('korwil','BNT-101'),[])
 assert.deepEqual(search('korwil','bnt-108'),['Lia Utami'])
 assert.deepEqual(search('member','BNT-108'),[])
 assert.deepEqual(search('guest','bayu@example.com'),[])
 assert.deepEqual(search('member','  Raka   Pradana '),['Raka Pradana'])
 members[0].intake.consent=false
 assert.deepEqual(search('admin','BNT-101'),[])
})

test('Filter status, wilayah, mobil dan urutan nama dapat digabung tanpa mengubah daftar',()=>{
 const db=seed()
 handle(db,'admin','POST','members',{name:'Uji',area:'Serci',car:'Xenia'})
 handle(db,'admin','POST','member-reviews',{memberId:'2',status:'verified',version:0})
 const members=handle(db,'admin','GET','members')
 const select=options=>directoryRows(members,'korwil','Serci',options)
 assert.deepEqual(select({}).counts,{pending:3,verified:1,correction:0,missing:1})
 assert.equal(select({status:'pending',area:'Tangkab'}).rows.length,0)
 assert.equal(select({status:'verified',area:'Serci',car:'Xenia'}).rows[0].member.name,'Bayu Putra')
 assert.deepEqual(select({area:'Serci',car:'Xenia',order:'desc'}).rows.map(r=>r.member.name),['Uji','Lia Utami','Bayu Putra'])
 assert.equal(select({order:'asc'}).rows[0].member.name,'Ayu Lestari')
 assert.equal(members[0].name,'Raka Pradana')
 assert.deepEqual(refreshPaths('member-reviews'),['members'])
})

test('Verifikasi menolak peran dan wilayah lain, tanpa mengubah akun atau isian formulir',()=>{
 const db=seed()
 const review=(key,memberId)=>handle(db,key,'POST','member-reviews',{memberId,status:'verified',version:0})
 const accounts=handle(db,'admin','GET','accounts')
 for(const key of ['guest','member','korwil','user-6'])assert.throws(()=>review(key,'5'),/Akses ditolak/)
 assert.throws(()=>review('admin','tidak-ada'),/Akses ditolak/)
 review('admin','5')
 const row=handle(db,'admin','GET','members')[5]
 assert.equal(row.review.status,'verified')
 assert.equal(row.review.reviewer,'AX-002')
 assert.deepEqual(row.intake,{consent:true,email:null,membershipNumber:null})
 assert.deepEqual(handle(db,'admin','GET','accounts'),accounts)
 for(const key of ['guest','member','korwil','user-6']){
  assert.deepEqual(Object.keys(handle(db,key,'GET','members')[5]),['name','area','car'])
 }
})

test('Dua Korwil Serci tidak saling menimpa keputusan dari tampilan lama',()=>{
 const db=seed()
 const submit=(key,status,version,reason)=>handle(db,key,'POST','member-reviews',{memberId:'2',status,version,reason})
 assert.throws(()=>submit('user-6','correction',0,''),/alasan/)
 assert.throws(()=>submit('user-6','invalid',0),/tidak valid/)
 submit('user-6','correction',0,'Nama tidak cocok')
 const latest=()=>handle(db,'user-7','GET','members')[2].review
 assert.equal(latest().reason,'Nama tidak cocok')
 assert.equal(latest().reviewer,'AX-007')
 assert.throws(()=>submit('user-7','verified',0),/telah berubah/)
 assert.throws(()=>submit('user-7','verified',1),/tidak valid/)
 submit('user-7','pending',1)
 assert.equal(latest().reason,undefined)
 submit('user-7','verified',2)
 assert.equal(latest().reviewer,'AX-008')
 assert.equal(latest().version,3)
})
