import {readFileSync as read,writeFileSync} from 'node:fs'
const html=read('dist/index.html','utf8').replace(/<!-- finder -->[\s\S]*?<!-- \/finder -->/,'')
const script=read('dist'+html.match(/src="([^"]+\.js)"/)[1],'utf8')
 .replace(/\/assets\/[\w-]+\.jpg/g,path=>"data:image/jpeg;base64,"+read("dist"+path).toString("base64"))
const styles=read('dist'+html.match(/href="([^"]+\.css)"/)[1],'utf8').replaceAll('/coast.svg','data:image/svg+xml;base64,'+read('public/coast.svg').toString('base64'))
if(html.includes('location.replace'))throw Error('Pengalihan Finder tidak boleh ada di demo')
const demo=html.replace(/<script[^>]+><\/script>/,'').replace(/<link[^>]+>/,()=>'<style>'+styles+'</style>').replace('</body>',()=>'<script>window.AXCN_OFFLINE=true</script><script type="module">'+script.replaceAll('</script','<\\/script')+'</script></body>')
writeFileSync('AXCN-Offline.html',demo)
writeFileSync('docs/index.html',demo)

// Album khusus Finder. Data pribadi tidak masuk ke build Vite atau Pages.
import {existsSync,readdirSync} from 'node:fs'
if(existsSync('.demo/album')){
 const album={}
 for(const file of readdirSync('.demo/album')){
  if(/^\d+\.jpg$/.test(file))album[file.slice(0,-4)]='data:image/jpeg;base64,'+read('.demo/album/'+file).toString('base64')
 }
 writeFileSync('AXCN-Lokal.html',demo.replace('window.AXCN_OFFLINE=true',()=> 'window.AXCN_OFFLINE=true;window.AXCN_ALBUM='+JSON.stringify(album)))
}
