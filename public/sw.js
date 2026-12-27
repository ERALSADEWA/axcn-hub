// Hanya halaman bantuan. Seluruh API, foto, dan halaman portal tetap melalui jaringan.
const cacheName='axcn-offline-v1'
const offlineFiles=['/offline.html','/offline.css','/axcn-192.png']
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(offlineFiles)))
})
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(names=>Promise.all(
  names.filter(name=>name.startsWith('axcn-offline-')&&name!==cacheName).map(name=>caches.delete(name))
 )).then(()=>self.clients.claim()))
})
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET')return
 const url=new URL(req.url)
 if(url.origin!==self.location.origin)return
 if(req.mode==='navigate'&&url.pathname==='/'){
  event.respondWith(fetch(req).catch(()=>caches.match('/offline.html',{cacheName})))
 }else if(offlineFiles.includes(url.pathname)){
  event.respondWith(caches.match(url.pathname,{cacheName}).then(hit=>hit||fetch(req)))
 }
})
