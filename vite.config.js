import { build, defineConfig } from 'vite'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { trialOpen } from './src/trial.js'
import {publicAlbum} from './src/album-release.js'
import { openDemo } from './local-api.js'

function configure(server) {
  const api = openDemo(join(server.config.root, '.demo'))
  server.middlewares.use('/api', api.middleware)
  server.httpServer?.once('close', api.close)
}

function trialBuild(){
  let config
  return {
    name:'axcn-trial-site',
    apply:'build',
    configResolved(resolved){config=resolved},
    async writeBundle(){
      if(config.build.ssr||config.env.VITE_AXCN_TRIAL==='off'||!trialOpen())return
      // Folder statis terpisah agar sesi dan klien HTTP tidak masuk ke simulasi.
      await build({root:config.root,mode:'trial',base:'/uji/',publicDir:false,logLevel:'warn',
        build:{outDir:resolve(config.root,config.build.outDir,'uji'),emptyOutDir:false}})
    }
  }
}

export default defineConfig(({mode})=>({
  server: {fs: {deny: ['**/_env*', '**/client_secret*.json', '**/.env', '**/.env.*', '.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.demo/**', '**/AXCN-Lokal.html']}},
  plugins: [
    mode==='online' && trialBuild(),
    mode==='trial' && {
      name:'axcn-trial-entry',
      transformIndexHtml(html){
        return html.replace(/<!-- finder -->[\s\S]*?<!-- \/finder -->/,'')
          .replace('<a href="./AXCN-Offline.html">Buka demo mandiri</a>','')
          .replace('<title>AXCN Banten Hub</title>','<meta name="robots" content="noindex"><title>Uji peran · AXCN Banten</title>')
      }
    },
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
        if(this.environment.config.build.ssr)return
        const notices=['NOTICE','LICENSE'].map(file=>readFileSync(join(this.environment.config.root,'src/vendor/qr',file),'utf8'))
        this.emitFile({type:'asset',fileName:'qr-license.txt',source:notices.join('\n')})
        if(mode!=='online')return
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
