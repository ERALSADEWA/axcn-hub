import React,{useState} from 'react'
import Icon from './Icon.jsx'
import Avatar from './Avatar.jsx'
export default function PostCard({post:p,save,guest}){
 const [open,setOpen]=useState(false)
 return <article><div className="row"><Avatar name={p.author}/><strong>{p.author}</strong><small className="tag">{p.tag}</small></div>
 <h3>{p.title}</h3><p>{p.body}</p>
 <div className="actions"><button aria-pressed={p.liked} onClick={()=>save('likes',{id:p.id,like:!p.liked})}><Icon name="suka"/>{p.count} Suka</button>
 <button aria-expanded={open} onClick={()=>setOpen(!open)}><Icon name="komentar"/>{p.comments.length} Komentar</button></div>
 {open&&<section>{p.comments.map((c,i)=><p key={i}><b>{c.name}</b> {c.text}</p>)}
 {guest?<p>Pilih Member di menu Demo untuk berkomentar.</p>:<form className="row" onSubmit={async e=>{e.preventDefault();const f=e.currentTarget;if(await save('comments',{id:p.id,text:f.elements.text.value}))f.reset()}}><input name="text" aria-label="Komentar" placeholder="Tulis komentar" maxLength="300" required/><button className="primary">Kirim</button></form>}</section>}
 </article>
}
