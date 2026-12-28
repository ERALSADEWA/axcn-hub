import express from 'express'
import { authenticate,requireRole } from '../auth.js'
import { d1 } from '../d1.js'
import { config,oauth,ensure } from '../googleMedia.js'
import { mediaStore,canUpload } from '../mediaStore.js'

export const googleMediaRouter=express.Router()
const staff=[authenticate(true),requireRole('admin','korwil')]
const cfg=config()
const enabled=(req,res,next)=>{
 if(!canUpload(cfg,req.account))return res.status(403).json({error:'Akses media Google belum aktif untuk akun ini.'})
 next()
}
googleMediaRouter.get('/google-media',...staff,async(req,res)=>{
 if(!canUpload(cfg,req.account))return res.json({enabled:false})
 res.json(await mediaStore(cfg,d1,req.account).dashboard())
})
googleMediaRouter.post('/google-media',...staff,enabled,async(req,res)=>{
 const input=req.body??{}
 if(input.action==='connect')return res.json(await oauth(cfg,d1).start(req.account,input.service))
 ensure(input.action==='start','Tindakan tidak tersedia.')
 res.json(await mediaStore(cfg,d1,req.account).start(input))
})
googleMediaRouter.get('/google-return',authenticate(true),requireRole('admin'),enabled,async(req,res)=>{
 res.set('Referrer-Policy','no-referrer')
 let status='failed'
 try{
  await oauth(cfg,d1).finish(req.account,req.query)
  status='connected'
 }catch{
  // Jangan catat kode otorisasi atau isi respons Google.
 }
 res.redirect(303,cfg.origin+'/?googleMedia='+status+'#portal')
})
googleMediaRouter.post('/google-chunk',...staff,enabled,express.raw({type:'application/octet-stream',limit:'2mb'}),async(req,res)=>{
 const id=req.get('X-Upload-ID'),position=req.get('X-Upload-Offset')
 ensure(/^\d+$/.test(position??''),'Posisi berkas tidak valid.')
 res.json(await mediaStore(cfg,d1,req.account).part(id,Number(position),req.body))
})
