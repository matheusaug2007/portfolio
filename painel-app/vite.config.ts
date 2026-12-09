import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Caminhos relativos: o endereço final ainda não foi escolhido.
  base: './',
  plugins: [react()],
  server: { port: 5180 },
})
