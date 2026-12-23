import test from 'node:test'
import assert from 'node:assert/strict'
import {Readable} from 'node:stream'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {seed} from '../demo.js'
import {openDemo} from '../local-api.js'

function scratch(t) {
  const dir = mkdtempSync(join(tmpdir(),'axcn-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  return dir
}

async function serve(dir, work) {
  const api = openDemo(dir)
  try {
    await work(async (path,role='guest',data,status=200)=>{
      const req = Readable.from(data ? [JSON.stringify(data)] : [])
      req.url = '/'+path
      req.method = data ? 'POST' : 'GET'
      req.headers = {'x-demo-role':role,'content-type':'application/json'}
      let body
      const res = {statusCode:200,setHeader(){},end(text){body=text}}
      await api.middleware(req,res)
      assert.equal(res.statusCode,status,body)
      return JSON.parse(body)
    })
  } finally {
    api.close()
  }
}

test('SQLite menjaga data lintas restart dan menolak penambahan di luar wilayah',async t=>{
  const dir = scratch(t)
  const member = {name:'Contoh Demo',area:'Serci 1',car:'Xenia'}
  await serve(dir,async call=>{
    assert.equal((await call('members')).length,8)
    await call('members','korwil',member,403)
    await call('members','admin',{...member,name:' '},400)
    await call('members','admin',member)
    await call('registrations','member',{id:'kopdar'})
    await call('comments','member',{id:'a',text:'Halo'})
    await call('likes','member',{id:'a',like:true})
    await call('posts','admin',{title:'Demo',body:'Coba'})
  })
  await serve(dir,async call=>{
    const members = await call('members')
    assert.equal(members.length,9)
    assert.deepEqual(members.at(-1),member)
    assert.equal((await call('events','member'))[0].registered,true)
    const posts = await call('posts','member')
    assert.equal(posts[0].title,'Demo')
    assert.equal(posts[1].comments[0].text,'Halo')
    assert.equal(posts[1].liked,true)
  })
})

test('Data JSON lama diimpor sekali',async t=>{
  const dir = scratch(t)
  const data = seed()
  data.members[0].name = 'Uji migrasi'
  writeFileSync(join(dir,'data.json'),JSON.stringify(data))
  await serve(dir,async call=>assert.equal((await call('profile','member')).name,'Uji migrasi'))
  writeFileSync(join(dir,'data.json'),JSON.stringify(seed()))
  await serve(dir,async call=>assert.equal((await call('profile','member')).name,'Uji migrasi'))
})

test('Akun yang dibuat Superadmin tetap bisa dipakai setelah server dimulai ulang',async t=>{
 const dir=scratch(t)
 await serve(dir,async call=>{
  await call('accounts','korwil',{id:'2'},403)
  await call('accounts','admin',{id:'2'})
 })
 await serve(dir,async call=>{
  const {key}=await call('demo-login','guest',{identifier:'ax003@example.com'})
  assert.equal((await call('profile',key)).name,'Bayu Putra')
  await call('accounts',key,undefined,403)
 })
})
