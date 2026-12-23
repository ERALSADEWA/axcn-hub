import {readFileSync as read,writeFileSync} from 'node:fs'
const html=read('dist/index.html','utf8').replace(/<!-- finder -->[\s\S]*?<!-- \/finder -->/,'')
const script=read('dist'+html.match(/src="([^"]+\.js)"/)[1],'utf8')
const styles=read('dist'+html.match(/href="([^"]+\.css)"/)[1],'utf8').replaceAll('/coast.svg','data:image/svg+xml;base64,'+read('public/coast.svg').toString('base64'))
if(html.includes('location.replace'))throw Error('Pengalihan Finder tidak boleh ada di demo')
const demo=html.replace(/<script[^>]+><\/script>/,'').replace(/<link[^>]+>/,()=>'<style>'+styles+'</style>').replace('</body>',()=>'<script>window.AXCN_OFFLINE=true</script><script type="module">'+script.replaceAll('</script','<\\/script')+'</script></body>')
writeFileSync('AXCN-Offline.html',demo)
