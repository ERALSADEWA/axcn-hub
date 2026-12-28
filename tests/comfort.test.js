import {test} from 'node:test'
import assert from 'node:assert/strict'
import {handle,seed} from '../demo.js'
import {todayWIB} from '../server/src/eventRules.js'
import {upcoming} from '../src/portal.js'
import {qrImage} from '../src/checkin.js'
import {workbook} from '../src/rosterExport.js'

test('Uji peran menampilkan antrean, pembatalan, dan pergantian peserta',()=>{
 const state=seed()
 const call=(role,data)=>handle(state,role,data?'POST':'GET','events',data)
 const draft={action:'create',capacity:1,date:todayWIB(),time:'08:00',name:'Kopdar',type:'Kopdar',place:'Serang',method:'qr',questions:[]}
 const {id}=call('admin',draft)
 for(const role of ['member','user-6'])handle(state,role,'POST','registrations',{id})
 assert.equal(call('user-6')[0].waiting,1)
 assert.equal(call('user-6')[0].registered,false)
 call('member',{id,action:'leave'})
 assert.equal(call('user-6')[0].registered,true)
 call('admin',{...draft,id,action:'edit',revision:0,place:'Aula'})
 assert.equal(call('user-6')[0].place,'Aula')
 call('admin',{id,action:'cancel',revision:1})
 assert.equal(upcoming(call('member')).some(e=>e.id===id),false)
 assert.throws(()=>handle(state,'member','POST','registrations',{id}))
})
test('Laporan Excel membatasi informasi dan menyimpan nama sebagai teks',async()=>{
 const file=workbook({name:'Jalan bersama',date:todayWIB()},[{name:'=A1 & <B>',email:'rahasia',answers:{q0:'privat'},login:'tersembunyi',waiting:1}])
 const text=await file.text()
 assert.ok(text.startsWith('PK'))
 assert.match(text,/xl\/worksheets\/sheet1.xml/)
 assert.match(text,/=A1 &amp; &lt;B&gt;/)
 assert.doesNotMatch(text,/rahasia|privat|tersembunyi|<f>/)
})
test('QR anggota yang panjang memakai ukuran otomatis, QR absen tetap ringkas',()=>{
 assert.equal(qrImage('0123456789').size,29)
 assert.ok(qrImage('AXCN-ID:'+'A'.repeat(50)).size>29)
})
