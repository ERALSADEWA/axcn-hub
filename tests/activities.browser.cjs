// Uji UI lewat berkas build yang dicegat oleh Playwright. Tidak menjalankan backend.
const {chromium}=require(require('node:path').resolve(process.argv[2]))
const {resolve,sep}=require('node:path')
const assert=require('node:assert/strict')

async function check(){
 const browser=await chromium.launch()
 const root=resolve('dist')
 try{
  for(const width of [320,390,768,1280]){
   const page=await browser.newPage({viewport:{width,height:860},reducedMotion:'reduce',serviceWorkers:'block',
    permissions:['geolocation'],geolocation:{latitude:-6.2,longitude:106.7,accuracy:7}})
   const failures=[]
   page.setDefaultTimeout(6000)
   page.on('pageerror',e=>failures.push(e.message))
   await page.route('**/*',async route=>{
    const u=new URL(route.request().url())
    const path=resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''))
    if(u.origin!=='https://axcn.test'||!path.startsWith(root+sep)||u.pathname.startsWith('/api/')){
     failures.push(u.pathname);return route.abort()
    }
    try{await route.fulfill({path})}catch{await route.fulfill({status:404})}
   })
   const button=name=>page.getByRole('button',{name,exact:true})
   const select=page.getByLabel('Ganti peran uji')
   const inspect=async stage=>{
    const issues=await page.evaluate(()=>{
     const bad=[]
     if(document.documentElement.scrollWidth>innerWidth)bad.push('Halaman terlalu lebar')
     for(const el of document.querySelectorAll('.activities button,.activities summary,.activities input,.activities select')){
      if(el.closest('details:not([open])')&&el.tagName!=='SUMMARY')continue
      const rect=el.getBoundingClientRect()
      if(!rect.width)continue
      if(rect.left< -1||rect.right>innerWidth+1||(rect.height<43.9&&el.type!=='checkbox'))bad.push(el.outerHTML.slice(0,100))
     }
     return bad
    })
    assert.deepEqual(issues,[],stage+' '+width+' '+JSON.stringify(issues))
   }
   await page.goto('https://axcn.test/uji/#admin')
   await button('Acara').click()
   await button('+ Buat kegiatan').click()
   const name=page.getByLabel('Nama kegiatan')
   await name.fill('Jelajah Banten')
   await page.getByLabel('Tempat bertemu').fill('Lapangan Serang')
   await button('+ Tambah pertanyaan').click()
   await page.getByLabel('Pertanyaan 1').fill('Ukuran kaus')
   await page.getByLabel('Jenis jawaban').selectOption('select')
   await page.getByLabel('Pilihan, pisahkan').fill('S, M, L')
   await inspect('Formulir')
   await button('Terbitkan kegiatan').click()
   const card=title=>page.locator('article.activity').filter({hasText:title})
   const qr=card('Jelajah Banten')
   await qr.locator('summary').click()
   await qr.getByText('Buka absensi',{exact:true}).click()
   const code=await qr.locator('.activity-qr strong').innerText()
   assert.match(code,/^[0-9A-F]{10}$/)
   await inspect('QR')
   await select.selectOption('member')
   await qr.locator('summary').waitFor({state:'detached'})
   await qr.getByRole('button',{name:/Saya ikut/}).click()
   await qr.locator('select[name=q0]').selectOption('M')
   await button('Kirim pendaftaran').click()
   await qr.getByLabel('Kode 10 karakter').fill(code)
   await button('Catat kehadiran').click()
   await qr.getByText(/Hadir pukul/).waitFor()
   await inspect('Hadir')
   await select.selectOption('admin')
   await qr.locator('summary').click()
   await qr.getByText('Ukuran kaus · M',{exact:true}).waitFor()
   await qr.getByText('1 peserta · 1 hadir',{exact:true}).waitFor()
   await button('+ Buat kegiatan').click()
   await name.fill('Kumpul GPS')
   await page.getByLabel('Tempat bertemu').fill('Titik B')
   await page.getByRole('button',{name:/Lokasi · 100 m/}).click()
   await page.getByLabel('Lintang').fill('-6.2')
   await page.getByLabel('Bujur').fill('106.7')
   await button('Terbitkan kegiatan').click()
   const gps=card('Kumpul GPS')
   await gps.locator('summary').click()
   await gps.getByText('Buka absensi',{exact:true}).click()
   await gps.getByText('Tutup absensi',{exact:true}).waitFor()
   await select.selectOption('member')
   await gps.locator('summary').waitFor({state:'detached'})
   await gps.getByRole('button',{name:'Saya ikut',exact:true}).click()
   await gps.getByRole('button',{name:'Absen dengan lokasi'}).click()
   await gps.getByText(/Hadir pukul/).waitFor()
   await inspect('GPS')
   assert.deepEqual(failures,[])
   console.log('Kegiatan, formulir, peserta, QR dan simulasi GPS OK',width)
   await page.close()
  }
 }finally{await browser.close()}
}
check().catch(error=>{console.error(error);process.exitCode=1})
