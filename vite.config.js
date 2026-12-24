import { defineConfig } from 'vite'
import { join } from 'node:path'
import { openDemo } from './local-api.js'

function configure(server) {
  const api = openDemo(join(server.config.root, '.demo'))
  server.middlewares.use('/api', api.middleware)
  server.httpServer?.once('close', api.close)
}

export default defineConfig(({mode})=>({
  server: {fs: {deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.demo/**', '**/AXCN-Lokal.html']}},
  plugins: [
    mode === 'online' && {
      name:'axcn-online-entry',
      transformIndexHtml(html){
        return html.replace(/<!-- finder -->[\s\S]*?<!-- \/finder -->/,'')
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
