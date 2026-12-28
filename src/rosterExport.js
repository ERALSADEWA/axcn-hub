// Paket Open XML tanpa kompresi. Semua masukan pengguna ditulis sebagai teks.
const utf8=new TextEncoder()
function header(size,fields){
 const bytes=new Uint8Array(size)
 const view=new DataView(bytes.buffer)
 for(const [pos,n,width=2] of fields)view[width===2?'setUint16':'setUint32'](pos,n,true)
 return bytes
}
function zip(files){
 const entries=[],index=[]
 let offset=0,indexSize=0
 for(const [path,xml] of Object.entries(files)){
  const name=utf8.encode(path),data=utf8.encode(xml)
  let crc=-1
  for(const b of data){
   crc^=b
   for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)
  }
  const common=[[4,20],[12,33],[14,~crc,4],[18,data.length,4],[22,data.length,4],[26,name.length]]
  entries.push(header(30,[[0,0x04034b50,4],...common]),name,data)
  index.push(header(46,[[0,0x02014b50,4],[4,20],...common.map(([p,...rest])=>[p+2,...rest]),[42,offset,4]]),name)
  offset+=30+name.length+data.length
  indexSize+=46+name.length
 }
 const count=index.length/2
 const end=header(22,[[0,0x06054b50,4],[8,count],[10,count],[12,indexSize,4],[16,offset,4]])
 return new Blob([...entries,...index,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
}
function escape(value){
 return String(value??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
}
export function workbook(event,rows){
 const ns='http://schemas.openxmlformats.org/'
 const main=ns+'spreadsheetml/2006/main'
 const rel=ns+'officeDocument/2006/relationships'
 const link=(type,target)=>`<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${rel}/${type}" Target="${target}"/></Relationships>`
 const clock=new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',dateStyle:'short',timeStyle:'short'})
 const table=[
  [event.name,event.date,event.cancelled?'Dibatalkan':event.place],
  ['Peserta',rows.filter(r=>!r.waiting).length,'Hadir',rows.filter(r=>r.attendedAt).length,'Antrean',rows.filter(r=>r.waiting).length],
  ['Nama','Wilayah','Mobil','Status','Waktu hadir (WIB)','Penumpang'],
  ...rows.map(r=>[r.name,r.area,r.car,r.waiting?'Antrean '+r.waiting:r.attendedAt?'Hadir':'Belum absen',r.attendedAt?clock.format(r.attendedAt):'',r.passengers])
 ]
 const body=table.map(row=>'<row>'+row.map(v=>typeof v==='number'?'<c><v>'+v+'</v></c>':'<c t="inlineStr"><is><t xml:space="preserve">'+escape(v)+'</t></is></c>').join('')+'</row>').join('')
 return zip({
  '[Content_Types].xml':`<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
  '_rels/.rels':link('officeDocument','xl/workbook.xml'),
  'xl/workbook.xml':`<workbook xmlns="${main}" xmlns:r="${rel}"><sheets><sheet name="Kehadiran" sheetId="1" r:id="rId1"/></sheets></workbook>`,
  'xl/_rels/workbook.xml.rels':link('worksheet','worksheets/sheet1.xml'),
  'xl/worksheets/sheet1.xml':`<worksheet xmlns="${main}"><cols><col min="1" max="6" width="25" customWidth="1"/></cols><sheetData>${body}</sheetData></worksheet>`
 })
}
export function downloadRoster(event,rows){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(workbook(event,rows))
 link.download='AXCN-'+event.date+'-'+event.name.replace(/[^a-z0-9-]+/gi,'-')+'.xlsx'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
