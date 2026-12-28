// Jalankan setelah node bundle.js, dengan lokasi Playwright sebagai argumen opsional.
const assert=require('node:assert/strict')
const {resolve}=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require(process.argv[2]?resolve(process.argv[2]):'playwright')

async function inspect(page,stage){
 const issues=await page.evaluate(()=>{
  const issues=[]
  if(document.documentElement.scrollWidth>innerWidth)issues.push('Halaman terlalu lebar')
  // Chromium dapat melaporkan lebar isi <details> tertutup. Ringkasannya tetap aktif.
  function visible(el){
   if(el.matches('details:not([open]) > :not(summary), details:not([open]) > :not(summary) *'))return false
   return el.checkVisibility({visibilityProperty:true})
  }
  const controls=[...document.querySelectorAll('button,a[href],summary')].filter(el=>!el.matches('.skip')&&visible(el))
  for(const el of controls){
   const rect=el.getBoundingClientRect()
   const label=el.getAttribute('aria-label')?.trim()||el.innerText.trim()||el.querySelector('img')?.alt.trim()
   if(!label||rect.width<43.9||rect.height<43.9||rect.left< -1||rect.right>innerWidth+1||
     el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)
    issues.push([label||'Tanpa label: '+el.outerHTML.slice(0,100),rect.x,rect.width,rect.height,el.scrollWidth,el.scrollHeight])
   for(const other of controls){
    if(other===el||other.parentElement!==el.parentElement)continue
    const b=other.getBoundingClientRect()
    if(Math.min(rect.right,b.right)-Math.max(rect.left,b.left)>1&&Math.min(rect.bottom,b.bottom)-Math.max(rect.top,b.top)>1)
     issues.push([label,'menimpa',other.innerText])
   }
  }
  for(const selector of ['.ax-links a','.ax-photo-caption button','.bar nav button','.post:first-of-type .actions button']){
   const row=[...document.querySelectorAll(selector)].filter(visible)
   if(row.length<2)continue
   if(row.some(el=>el.offsetTop!==row[0].offsetTop||el.offsetHeight!==row[0].offsetHeight))
    issues.push([selector,'tidak sejajar'])
  }
  return issues
 })
 if(issues.length)assert.fail(stage+' '+page.viewportSize().width+'px · '+issues.length+' masalah '+JSON.stringify(issues.slice(0,4)))
}

async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage()
  page.setDefaultTimeout(8000)
  const button=name=>page.getByRole('button',{name,exact:typeof name==='string'})
  const widths=[320,360,390,540,768,801,820,821,830,1024,1280]
  async function sweep(stage){
   for(const width of widths){
    await page.setViewportSize({width,height:830})
    await inspect(page,stage)
   }
   console.log(stage+' OK',widths.join(', '))
  }
  await page.goto(pathToFileURL('AXCN-Lokal.html').href)
  await page.locator('.ax-feature').waitFor()
  await sweep('Publik')
  await page.locator('.ax-links a[href="#galeri"]').click()
  await button('Deklarasi').click()
  await page.locator('.ax-grid button').click()
  await page.locator('dialog[open]').waitFor()
  assert.equal(await page.locator('dialog[open] .ax-line button').count(),0)
  await page.keyboard.press('Escape')
  await page.locator('.ax-top .ax-action').click()
  await button(/Superadmin AX-002/).waitFor()
  await sweep('Login')
  await button(/Superadmin AX-002/).click()
  await page.locator('.post').first().waitFor()
  await sweep('Beranda')
  await button(/Tulis kabar/).click()
  await page.locator('.editor').waitFor()
  await sweep('Editor')
  await button('Batal').click()
  await page.locator('.post').first().getByRole('button',{name:/Komentar/}).click()
  await page.getByRole('textbox',{name:'Komentar'}).waitFor()
  await page.locator('.theme').click()
  await sweep('Komentar, tema kedua')
  await button('Acara').click()
  await sweep('Acara')
  await button('Anggota').click()
  const summaries=page.locator('.member-record > summary:visible')
  assert.equal(await summaries.count(),8)
  assert.equal(await page.locator('.member-review button:visible').count(),0)
  await sweep('Anggota')
  await summaries.first().click()
  await button('Verifikasi data').waitFor()
  await button('Tandai untuk koreksi').waitFor()
  assert.equal(await page.locator('.member-review button:visible').count(),2)
  await inspect(page,'Satu detail terbuka')
  await summaries.first().press('Enter')
  await page.locator('.member-record[open]').waitFor({state:'detached'})
  const search=page.getByRole('searchbox',{name:'Cari anggota'})
  await search.fill('bnt-101')
  assert.equal(await page.locator('.member-record').count(),1)
  const record=page.locator('.member-record').filter({hasText:'BNT-101'})
  await record.locator('summary').click()
  await record.getByText('ax001@example.com',{exact:true}).waitFor()
  await sweep('Detail anggota')
  await record.getByRole('button',{name:'Tandai untuk koreksi'}).click()
  await record.locator('select[name=reason]').selectOption({label:'Nama tidak cocok'})
  await sweep('Koreksi formulir')
  await button('Simpan koreksi').click()
  await record.getByText(/Alasan koreksi.*Nama tidak cocok/).waitFor()
  await button('Tinjau ulang').click()
  await button('Verifikasi data').click()
  await record.locator('.review-state[data-state=verified]').waitFor()
  await record.locator('summary').press('Enter')
  await record.locator('.member-info').waitFor({state:'hidden'})
  await inspect(page,'Detail ditutup')
  await button('Hapus filter').click()
  await button(/^Terverifikasi/).click()
  assert.equal(await page.locator('.member-record').count(),1)
  await button('Hapus filter').click()
  await page.getByLabel('Urutkan').selectOption('asc')
  assert.equal(await page.locator('.member-name b').first().innerText(),'Ayu Lestari')
  await button('Kelola akun').click()
  await sweep('Akun')
  await button('Media').click()
  await sweep('Media')
  await button('Profil').click()
  await sweep('Profil')
  await page.locator('.notice a').focus()
  await page.keyboard.press('Enter')
  await page.locator('.ax-top').waitFor()
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
