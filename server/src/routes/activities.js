import {Router} from 'express'
import {authenticate} from '../auth.js'
import {d1} from '../d1.js'
import {eventStore} from '../eventStore.js'
import {createRateLimiter} from '../rateLimiter.js'

const store=eventStore(d1)
export const activityRouter=Router()
const actor=req=>req.account?{id:req.account.accountId,role:req.account.role,car:req.account.car}:null
const limit=createRateLimiter({keyPrefix:'attendance',keyGenerator:req=>req.account.accountId,windowMs:60000,limit:8,
 message:{error:'Terlalu banyak percobaan absensi. Tunggu sebentar.'}})

activityRouter.get('/events',authenticate(false),async(req,res)=>{
 res.json(await store.list(actor(req)))
})
activityRouter.post('/registrations',authenticate(true),async(req,res)=>{
  if (req.account.staffOnly) return res.status(403).json({error:'Pendaftaran hanya untuk anggota.'})
 const result=await store.join(actor(req),req.body??{})
 res.status(result.exists?200:201).json(result)
})
activityRouter.post('/events',authenticate(true),
 (req,res,next)=>req.body?.action==='attend'?limit(req,res,next):next(),
 async(req,res)=>{
  const result=await store.action(actor(req),req.body??{})
  res.status(req.body?.action==='create'?201:200).json(result)
 })
