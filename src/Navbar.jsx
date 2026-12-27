import React from 'react'
import {online} from './api.js'
import {Brand} from './Brand.jsx'
import Icon from './Icon.jsx'
export const roles={member:'Member',guest:'Pengunjung',korwil:'Korwil',admin:'Super Admin'}
const pages=['Beranda','Anggota','Acara','Profil']
export default function Navbar({page,go,role,logout,dark,toggle}){
 return <header><div className="wrap bar"><button className="brand" onClick={()=>go('Beranda')} aria-label="Beranda AXCN Banten"><Brand/></button>
 <nav aria-label="Portal anggota">{(!online&&role!=='guest'?[...pages.slice(0,3),'Media','Profil']:pages).map(p=><button key={p} aria-current={page===p?'page':undefined} onClick={()=>go(p)}><Icon name={p}/>{p}</button>)}</nav>
 <button className="theme" onClick={toggle} aria-label={dark?'Tema terang':'Tema gelap'}><Icon name={dark?'terang':'gelap'}/></button>
 <button className="link" onClick={logout}>{role==='guest'?'Masuk':'Keluar'}</button></div></header>
}
