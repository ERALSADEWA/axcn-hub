import {defineConfig} from 'vite'
import fs from 'node:fs'
import {handle,seed} from './demo.js'
function configure(server){
 const file='.demo/data.json'
 const db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):seed()
 server.middlewares.use('/api',async(req,res)=>{
  res.setHeader('Content-Type','application/json')
  res.setHeader('Cache-Control','no-store')
  try{
   let body=''
   for await(const chunk of req){body+=chunk;if(body.length>8192)throw Error('Data terlalu panjang.')}
   if(req.method==='POST'&&req.headers['content-type']!=='application/json')throw Error('Gunakan JSON.')
   const copy=req.method==='POST'?structuredClone(db):db
   const result=handle(copy,req.headers['x-demo-role'],req.method,req.url.slice(1),JSON.parse(body||'{}'))
   if(copy!==db){
    fs.mkdirSync('.demo',{recursive:true})
    fs.writeFileSync(file+'.tmp',JSON.stringify(copy))
    fs.renameSync(file+'.tmp',file)
    Object.assign(db,copy)
   }
   res.end(JSON.stringify(result))
  }catch(e){res.statusCode=e.message==='Akses ditolak'?403:400;res.end(JSON.stringify({error:e.code?'Gagal menyimpan data.':e.message}))}
 })
}
export default defineConfig({plugins:[{name:'axcn-demo',configureServer:configure,configurePreviewServer:configure}]})
