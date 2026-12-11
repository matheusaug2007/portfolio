import path from 'node:path'
import react from '@vitejs/plugin-react'
import sirv from 'sirv'
import { defineConfig, type Plugin } from 'vite'

// Só no `npm run dev`: serve o site público (pasta pai) em `/`, para as imagens do site e a
// prévia dos textos funcionarem aqui também. Não entra no build.
function servirSite(): Plugin {
  const paginas = ['/', '/index.html']
  const liberados = ['/imagens/', '/assets/']
  return {
    name: 'servir-site-na-previa',
    apply: 'serve',
    configureServer(servidor) {
      const arquivos = sirv(path.resolve(__dirname, '..'), { dev: true })
      servidor.middlewares.use((req, res, next) => {
        const endereco = (req.url ?? '').split('?')[0]
        if (paginas.includes(endereco) || liberados.some((inicio) => endereco.startsWith(inicio))) {
          return arquivos(req, res, next)
        }
        next()
      })
    },
  }
}

// O painel é servido em /painel/, no endereço painel.matheuscode.dev.br. O build vai direto para ../painel.
export default defineConfig({
  base: '/painel/',
  plugins: [react(), servirSite()],
  server: { port: 5180 },
  build: {
    outDir: '../painel',
    emptyOutDir: true,
  },
})
