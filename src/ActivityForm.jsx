import React,{useState} from 'react'
import {eventInput,todayWIB} from '../server/src/eventRules.js'
import MeetingMap from './MeetingMap.jsx'
import {locate} from './checkin.js'

export default function ActivityForm({save,cancel,source,editing,planning}){
 const locked=editing&&source.count>0
 const initialQuestions=source?.extra&&!editing
  ?[{key:'passengers',label:'Jumlah penumpang selain pengemudi',type:'select',required:true,options:['0','1','2','3','4','5','6']},...(source.questions??[])]
  :source?.questions??[]
 const [questions,set]=useState(()=>initialQuestions.map(q=>({...q,id:q.key,choices:q.options?.join(', ')??''})))
 const [method,select]=useState(source?.method??'qr')
 const [point,move]=useState(source?.center??{lat:'',lng:''})
 const [error,fail]=useState('')
 const [finding,wait]=useState(false)
 function change(id,patch){set(list=>list.map(q=>q.id===id?{...q,...patch}:q))}
 async function find(){
  wait(true);fail('')
  try{
   const {lat,lng}=await locate()
   move({lat:lat.toFixed(6),lng:lng.toFixed(6)})
  }catch(e){fail(e.message)}finally{wait(false)}
 }
 async function submit(e){
  e.preventDefault()
  const fields=Object.fromEntries(new FormData(e.currentTarget))
  fail('')
  try{
   const event=eventInput({...fields,required:!!fields.required,method,
    center:{lat:parseFloat(point.lat),lng:parseFloat(point.lng)},
    profileFields:locked?source.profileFields:['login','email'].filter(k=>fields[k]),
    questions:questions.map(q=>({...q,options:q.choices.split(',').map(s=>s.trim())}))})
   const capacity=fields.capacity?Number(fields.capacity):null
   if(await save('events',{action:editing?'edit':'create',...(editing?{id:source.id,revision:source.revision}:{}),...event,capacity}))cancel()
  }catch(err){fail(err.message)}
 }
 return <form className="activity-form panel" onSubmit={submit}>
  <h2>{editing?'Ubah kegiatan':source?'Salin kegiatan':'Buat kegiatan'}</h2>
  {editing&&<p>Menyimpan perubahan akan menutup absensi. Beri tahu peserta setelah menyimpan.</p>}
  {source&&!editing&&<p>Daftar peserta dan kehadiran dimulai dari kosong.</p>}
  <fieldset><legend>Waktu dan tempat</legend>
   <div className="activity-pair">
    <label>Nama kegiatan<input required autoFocus name="name" defaultValue={source?.name} maxLength={90} placeholder="Kopdar akhir pekan"/></label>
    <label>Jenis kegiatan<select name="type" defaultValue={source?.type}>{['Kopdar','Kopsan','Touring','Sosial','Anniversary','Lainnya'].map(t=><option key={t}>{t}</option>)}</select></label>
    <label>Tanggal<input type="date" name="date" required defaultValue={editing?source.date:todayWIB()} min={todayWIB()}/></label>
    <label>Jam mulai (WIB)<input type="time" name="time" defaultValue={source?.time.replace('.',':')??'09:00'} required/></label>
   </div>
   <label>Tempat bertemu<input required name="place" defaultValue={source?.place} maxLength={140} placeholder="Nama tempat dan patokan"/></label>
    {planning&&<label>Batas peserta (opsional)<input type="number" inputMode="numeric" min="1" max="10000" name="capacity" defaultValue={source?.capacity??''} placeholder="Tanpa batas"/><small>Jika penuh, peserta berikutnya masuk daftar tunggu.</small></label>}
   <label className="activity-check"><input defaultChecked={source?.required} name="required"  type="checkbox"/>Wajib untuk seluruh anggota</label>
  </fieldset>
  <fieldset disabled={locked}><legend>Formulir peserta</legend>
   {locked&&<p>Isian terkunci karena sudah ada peserta.</p>}
   <p>Nama, wilayah, dan mobil sudah tersedia dari profil. Tanpa pertanyaan tambahan, anggota cukup menekan “Saya ikut”.</p>
   <div className="activity-actions">
    <label className="activity-check"><input type="checkbox" name="email" defaultChecked={source?.profileFields?.includes('email')}/>Sertakan email akun</label>
    <label className="activity-check"><input type="checkbox" name="login" defaultChecked={source?.profileFields?.includes('login')}/>Sertakan ID login</label>
   </div>
   {questions.map((q,i)=><div key={q.id} className="question-row">
    <div className="activity-pair">
     <label>Pertanyaan {i+1}<input required maxLength={100} value={q.label} onChange={e=>change(q.id,{label:e.target.value})} placeholder="Contoh: Ukuran kaus"/></label>
     <label>Jenis jawaban<select value={q.type} onChange={e=>change(q.id,{type:e.target.value})}>
      <option value="text">Teks pendek</option><option value="number">Bilangan bulat positif atau nol</option><option value="select">Pilih satu</option>
     </select></label>
    </div>
    {q.type==='select'&&<label>Pilihan, pisahkan dengan koma<input required value={q.choices} onChange={e=>change(q.id,{choices:e.target.value})} placeholder="S, M, L, XL"/></label>}
    <div className="activity-actions">
     <label className="activity-check"><input type="checkbox" checked={q.required} onChange={e=>change(q.id,{required:e.target.checked})}/>Wajib diisi</label>
     <button className="link" type="button" onClick={()=>set(questions.filter(x=>x.id!==q.id))}>Hapus pertanyaan {i+1}</button>
    </div>
   </div>)}
   {questions.length<10&&<button className="activity-outline" type="button" onClick={()=>set([...questions,{id:crypto.getRandomValues(new Uint32Array(1))[0],type:'text',required:true,choices:'',label:''}])}>+ Tambah pertanyaan</button>}
   <small>Hindari meminta NIK, sandi, atau dokumen pribadi.</small>
  </fieldset>
  <fieldset><legend>Absensi di lokasi</legend>
   <div className="activity-pair">
    {['qr','gps'].map(m=><button type="button" key={m} className="method" aria-pressed={method===m} onClick={()=>select(m)}>
     <b>{m==='qr'?'Kode QR':'Lokasi · 100 m'}</b>
     <small>{m==='qr'?'Tampilkan kode selama dua menit.':'Peserta membagikan lokasi satu kali.'}</small>
    </button>)}
   </div>
   {method==='gps'&&<>
    <p>Tentukan pusat area kumpul. Gunakan lokasi perangkat jika kamu sudah di tempat, atau salin koordinat dari peta.</p>
    <button className="activity-outline" type="button" disabled={finding} onClick={find}>{finding?'Mencari lokasi…':'Gunakan lokasi saya'}</button>
    <MeetingMap point={point} move={move}/>
    <div className="activity-pair">{['lat','lng'].map(k=><label key={k}>{k==='lat'?'Lintang':'Bujur'}
     <input required type="number" step="any" min={k==='lat'?-90:-180} max={k==='lat'?90:180} value={point[k]} onChange={e=>move({...point,[k]:e.target.value})}/>
    </label>)}</div>
   </>}
   <small>Panitia membuka absensi pada hari kegiatan sesuai waktu WIB.</small>
  </fieldset>
  {error&&<p role="alert">{error}</p>}
  <div className="activity-actions"><button className="primary" disabled={finding}>{editing?'Simpan perubahan':'Terbitkan kegiatan'}</button><button type="button" onClick={cancel}>Batal</button></div>
 </form>
}
