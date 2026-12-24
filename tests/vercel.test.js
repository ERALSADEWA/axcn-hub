import {test} from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'vite'
import {readFileSync} from 'node:fs'

test('Hanya build demo Vercel yang mengaktifkan data browser',async()=>{
 const config=JSON.parse(readFileSync('vercel.json','utf8'))
 assert.equal(config.buildCommand,'npm run build -- --mode online')
 for(const mode of ['demo','production','online']){
  const result=await build({mode,logLevel:'error',build:{write:false}})
  const files=result.output
  const html=files.find(file=>file.fileName==='index.html').source
  assert.equal(html.includes('window.AXCN_OFFLINE=true'),mode==='demo')
  if(mode==='online'){
   const js=files.filter(f=>f.type==='chunk').map(f=>f.code).join('')
   assert.ok(!js.includes('x-demo-role'))
   assert.ok(!js.includes('demo-login'))
   assert.ok(js.includes('same-origin'))
  }
  assert.ok(!files.some(file=>/AXCN-Lokal|\.demo\/|\.sqlite/.test(file.fileName)))
 }
})

test('Tab akun online hanya muncul untuk admin dan kedua rute tersedia melalui Vercel',async()=>{
 const {createElement}=await import('react')
 const {renderToStaticMarkup}=await import('react-dom/server')
 const {App}=await importAfterBuild()
 for(const role of ['guest','member','korwil','admin']){
  const html=renderToStaticMarkup(createElement(App,{initialPage:'Anggota',initialRole:role,initialData:{members:[],profile:role==='guest'?null:{role,area:'Serci'}}}))
  assert.equal(html.includes('Kelola akun'),role==='admin')
 }
 const route=JSON.parse(readFileSync('vercel.json','utf8')).rewrites[0].source
 for(const name of ['register','unlinked-members'])assert.ok(route.includes(name))
 async function importAfterBuild(){
  await build({mode:'online',logLevel:'error',build:{ssr:'src/main.jsx',outDir:'dist/ssr-online'}})
  return import('../dist/ssr-online/main.js')
 }
})
