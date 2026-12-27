import { defineConfig } from 'vite'
import { join } from 'node:path'
import {publicAlbum} from './src/album-release.js'
import { openDemo } from './local-api.js'

function configure(server) {
  const api = openDemo(join(server.config.root, '.demo'))
  server.middlewares.use('/api', api.middleware)
  server.httpServer?.once('close', api.close)
}

export default defineConfig(({mode})=>({
  server: {fs: {deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.demo/**', '**/AXCN-Lokal.html']}},
  plugins: [
    {
      name:'axcn-public-album',
      configureServer(server){
        const photos=publicAlbum(server.config.root)
        server.middlewares.use((req,res,next)=>{
          const file=photos.get(req.url?.split('?')[0].slice(1))
          if(!file)return next()
          res.setHeader('Content-Type','image/jpeg')
          res.end(file)
        })
      },
      generateBundle(){
        if(mode!=='online'||this.environment.config.build.ssr)return
        const files=publicAlbum(this.environment.config.root,process.env.VERCEL==='1')
        for(const [fileName,source] of files)this.emitFile({type:'asset',fileName,source})
      }
    },
    mode === 'online' && {
      name:'axcn-online-entry',
      transformIndexHtml(html){
        return html.replace(/<!-- finder -->[\s\S]*?<!-- \/finder -->/,'')
          .replace('</head>', `<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/axcn-192.png">
<link rel="icon" href="/axcn-192.png">
<meta name="theme-color" content="#090909">
</head>`)
          .replace('<a href="./AXCN-Offline.html">Buka demo mandiri</a>','')
      }
    },
    mode === "demo" && {
      name: "axcn-browser-demo",
      apply: "build",
      transformIndexHtml(){
        return [{tag:"script", children:"window.AXCN_OFFLINE=true", injectTo:"head-prepend"}]
      }
    },
    {name:'axcn-demo', configureServer:configure, configurePreviewServer:configure}]
}))
