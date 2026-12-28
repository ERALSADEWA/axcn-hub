import React,{useState} from 'react'
import {correctionReasons} from '../demo.js'
import {reviewLabels} from './memberDirectory.js'

const date=new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Jakarta'})

export default function MemberReview({member,save}){
 const [correcting,correct]=useState(false)
 const {review,memberId}=member
 if(!review||!memberId||member.intake?.consent!==true)return null
 const submit=(status,reason)=>save('member-reviews',{memberId,status,version:review.version,reason})
 return <div className="member-review">
  <strong>{reviewLabels[review.status]}</strong>
  {review.reviewer&&<small>{review.reviewer} · {date.format(new Date(review.at))} WIB</small>}
  {review.reason&&<p>Alasan koreksi: {review.reason}</p>}
  {review.status!=='pending'?
   <button className="link" onClick={()=>submit('pending')}>Tinjau ulang</button>
   :correcting?<form onSubmit={e=>{
    e.preventDefault()
    submit('correction',e.currentTarget.elements.reason.value)
   }}>
    <label>Alasan koreksi
     <select name="reason" defaultValue="" required>
      <option value="" disabled>Pilih alasan</option>
      {correctionReasons.map(reason=><option key={reason}>{reason}</option>)}
     </select>
    </label>
    <div className="review-controls">
     <button className="primary">Simpan koreksi</button>
     <button type="button" onClick={()=>correct(false)}>Batal</button>
    </div>
   </form>:<>
    <p>Cocokkan data dengan daftar Korwil. Nomor anggota dan email boleh kosong.</p>
    <div className="review-controls">
     <button className="primary" onClick={()=>submit('verified')}>Verifikasi data</button>
     <button onClick={()=>correct(true)}>Tandai untuk koreksi</button>
    </div>
   </>}
 </div>
}
