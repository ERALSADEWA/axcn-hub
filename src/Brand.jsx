import React,{useState} from 'react'
import {online} from './api.js'
import {siteURL} from './album.js'
import banten from './assets/banten.jpg'

export function Brand(){
 return <img className="axcn-original" src={banten} alt="AXCN Banten" width="1400" height="1002"/>
}

export function EntryHeader(){
 return <header className="entry-header"><div className="wrap">
  <a href="#komunitas"><Brand/></a>
  <a href="#komunitas">← Situs publik</a>
 </div></header>
}

export function ArchiveCover(){
 const [failed,hide]=useState(false)
 const photo=online||import.meta.env.DEV?'/album/321.jpg':
   globalThis.location?.hostname==='eralsadewa.github.io'?siteURL+'/album/321.jpg':globalThis.AXCN_ALBUM?.[321]
 if(!photo||failed)return null
 return <figure className="entry-cover">
  <img src={photo} alt="Anggota AXCN Banten pada ulang tahun keempat" onError={()=>hide(true)}/>
  <figcaption>Anniversary ke-4 · AXCN Banten</figcaption>
 </figure>
}
