import React,{useState,useEffect} from 'react'

const clamp=(n,min,max)=>Math.max(min,Math.min(n,max))
export function project(lat,lng,z){
 const world=256*2**z
 return [world*(lng+180)/360,world*(1-Math.asinh(Math.tan(clamp(lat,-85,85)*Math.PI/180))/Math.PI)/2]
}
export function coordinates(x,y,z){
 const world=256*2**z
 return {lat:clamp(Math.atan(Math.sinh(Math.PI*(1-2*y/world)))*180/Math.PI,-85,85).toFixed(6),
  lng:clamp(x/world*360-180,-180,180).toFixed(6)}
}
export default function MeetingMap({point,move}){
 const [active,start]=useState(false)
 const [error,fail]=useState(false)
 const [zoom,scale]=useState(15)
 const [view,pan]=useState(null)
 useEffect(()=>pan(null),[point.lat,point.lng])
 if(!active)return <div className="map-choice">
  <button type="button" className="activity-outline" onClick={()=>start(true)}>Pilih di peta</button>
  <small>Saat dibuka, OpenStreetMap memuat gambar area peta.</small>
 </div>
 const has=point.lat!==''&&point.lng!==''&&Math.abs(point.lat)<=85&&Math.abs(point.lng)<=180
 const center=view??(has?point:{lat:-6.1783,lng:106.6319})
 const [cx,cy]=project(+center.lat,+center.lng,zoom)
 const [px,py]=has?project(+point.lat,+point.lng,zoom):[0,0]
 const images=[]
 for(let i=Math.floor((cx-256)/256);i<=Math.floor((cx+256)/256);i++)
  for(let j=Math.floor((cy-160)/256);j<=Math.floor((cy+160)/256);j++){
   if(i<0||j<0||i>=2**zoom||j>=2**zoom)continue
   const tile=zoom+'/'+i+'/'+j
   images.push(<image key={tile} x={i*256-cx+256} y={j*256-cy+160} width="256" height="256"
    href={'https://tile.openstreetmap.org/'+tile+'.png'} onError={()=>fail(true)}/>)
  }
 function choose(dx,dy){move(coordinates(cx+dx,cy+dy,zoom));pan(null)}
 return <div className="map-choice">
  <p>Sentuh tempat bertemu. Lingkaran menunjukkan batas absen 100 meter.</p>
  <svg className="meet-map" viewBox="0 0 512 320" role="img" aria-label="Peta titik kumpul" onClick={e=>{
   const r=e.currentTarget.getBoundingClientRect()
   choose((e.clientX-r.left)*512/r.width-256,(e.clientY-r.top)*320/r.height-160)
  }}>
   {images}
   {has&&<g transform={'translate('+(px-cx+256)+' '+(py-cy+160)+')'}>
    <circle r={100*256*2**zoom/(40075017*Math.cos(+point.lat*Math.PI/180))} fill="#b91c2e25" stroke="#b91c2e" strokeWidth="3"/>
    <circle r="9" fill="#b91c2e" stroke="white" strokeWidth="3"/>
   </g>}
  </svg>
  <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>
  {error&&<p role="alert">Sebagian peta tidak termuat. Gunakan lokasi saya atau masukkan koordinat.</p>}
  <div className="map-buttons">
   <button type="button" onClick={()=>scale(zoom-1)} disabled={zoom<=9}>Perkecil</button>
   <button type="button" onClick={()=>scale(zoom+1)} disabled={zoom>=18}>Perbesar</button>
   {[[0,-112,'↑'],[-160,0,'←'],[160,0,'→'],[0,112,'↓']].map(([x,y,label],i)=>
    <button key={i} type="button" aria-label={'Geser ke '+['utara','barat','timur','selatan'][i]} onClick={()=>pan(coordinates(cx+x,cy+y,zoom))}>{label}</button>)}
   <button type="button" onClick={()=>choose(0,0)}>Pilih tengah peta</button>
  </div>
 </div>
}
