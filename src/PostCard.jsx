import React,{useId,useState} from 'react'
import Icon from './Icon.jsx'
import Avatar from './Avatar.jsx'
export default function PostCard({post:p,save,guest,logout}){
 const [open,setOpen]=useState(false)
 const [text,write]=useState('')
 const [sent,notify]=useState(false)
 const region=useId()
 async function submit(e){
  e.preventDefault()
  const body=text.trim()
  if(!body)return
  if(await save('comments',{id:p.id,text:body})){
   write('');notify(true)
  }
 }
 return <article className="post">
  <div className="row"><Avatar name={p.author}/><strong>{p.author}</strong><small className="tag">{p.tag}</small></div>
  <h3>{p.title}</h3><p>{p.body}</p>
  <div className="actions">
   <button aria-pressed={!!p.liked} onClick={()=>guest?logout():save('likes',{id:p.id,like:!p.liked})}><Icon name="suka"/>{p.count} Suka</button>
   <button aria-expanded={open} aria-controls={region} onClick={()=>setOpen(!open)}><Icon name="komentar"/>{p.comments.length} Komentar</button>
  </div>
  <section id={region} hidden={!open} className="discussion" aria-label={'Komentar untuk '+p.title}>
   {p.comments.map((c,i)=><div className="reply" key={i}><Avatar name={c.name}/><div><strong>{c.name}</strong><p>{c.text}</p></div></div>)}
   {!p.comments.length&&<p>Belum ada komentar.</p>}
   {guest?<button className="link" onClick={logout}>Masuk untuk berkomentar →</button>:<form onSubmit={submit}>
    <textarea name="text" rows={2} aria-label="Komentar" placeholder="Tulis komentar…" value={text} onChange={e=>{write(e.target.value);notify(false)}} maxLength={300} required/>
    <div className="row"><small role="status">{sent?'Komentar terkirim':text.length+' / 300'}</small>
     <button className="primary" disabled={!text.trim()}><Icon name="kirim"/>Kirim</button>
    </div>
   </form>}
  </section>
 </article>
}
