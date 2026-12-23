import { defineConfig } from 'vite'
import { join } from 'node:path'
import { openDemo } from './local-api.js'

function configure(server) {
  const api = openDemo(join(server.config.root, '.demo'))
  server.middlewares.use('/api', api.middleware)
  server.httpServer?.once('close', api.close)
}

export default defineConfig({
  server: {fs: {deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.demo/**', '**/AXCN-Lokal.html']}},
  plugins: [{name:'axcn-demo', configureServer:configure, configurePreviewServer:configure}]
})
