import {test} from 'node:test'
import assert from 'node:assert/strict'
import {handle,seed} from '../demo.js'
import {todayWIB} from '../server/src/eventRules.js'
import {qrPath} from '../src/checkin.js'
import {refreshPaths} from '../src/portal.js'

test('Lima peran di tab uji dapat dipakai untuk menguji kegiatan dan absensi QR',()=>{
 const state=seed()
 const call=(role,data)=>handle(state,role,data?'POST':'GET','events',data)
 const event={action:'create',date:todayWIB(),time:'10:00',name:'Kopdar pagi',type:'Kopdar',place:'Serang',method:'qr',questions:[{label:'Menu',type:'text',required:true}]}
 assert.throws(()=>call('member',event))
 const {id}=call('user-6',event)
 assert.throws(()=>handle(state,'member','POST','registrations',{id}))
 handle(state,'member','POST','registrations',{id,answers:{q0:'Bubur'}})
 assert.equal(call('member')[0].registered,true)
 assert.equal(call('admin')[0].count,1)
 assert.throws(()=>call('user-7',{action:'roster',id}))
 call('user-6',{action:'open',id})
 const {code}=call('user-6')[0]
 assert.equal(call('member')[0].code,undefined)
 assert.ok(qrPath(code).length>300)
 call('member',{id,action:'attend',code})
 const [entry]=call('admin',{action:'roster',id})
 assert.equal(entry.answers.q0,'Bubur')
 assert.ok(entry.attendedAt)
 assert.deepEqual(refreshPaths('events'),['events'])
})
