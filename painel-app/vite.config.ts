import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// O painel é servido em /painel/ (mesma origem do site). O build vai direto para ../painel.
export default defineConfig({
  base: '/painel/',
  plugins: [react()],
  server: { port: 5180 },
  build: {
    outDir: '../painel',
    emptyOutDir: true,
  },
})
