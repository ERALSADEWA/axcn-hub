import React from 'react'
import Icon from './Icon.jsx'
export const roles={member:'Member',guest:'Pengunjung',korwil:'Korwil Kota Tangerang',admin:'Super Admin'}
const pages=['Beranda','Anggota','Acara','Profil']
export default function Navbar({page,go,role,switchRole,dark,toggle}){
 return <header><div className="wrap bar"><button className="brand" onClick={()=>go('Beranda')}>AXCN <small>BANTEN</small></button>
 <nav>{pages.map(p=><button key={p} aria-current={page===p?'page':undefined} onClick={()=>go(p)}><Icon name={p}/>{p}</button>)}</nav>
 <button className="theme" onClick={toggle} aria-label={dark?'Tema terang':'Tema gelap'}><Icon name={dark?'terang':'gelap'}/></button>
 <label className="role">Demo<select aria-label="Peran demo" value={role} onChange={e=>switchRole(e.target.value)}>{Object.entries(roles).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label></div></header>
}
