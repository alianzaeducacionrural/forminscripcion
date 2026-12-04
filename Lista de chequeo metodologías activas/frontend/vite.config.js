import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// `base` debe coincidir con el slug del workflow de Pages del monorepo.
export default defineConfig({
  plugins: [react()],
  base: '/forminscripcion/chequeo-metodologias-activas/',
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        admin: resolve(import.meta.dirname, 'admin/index.html'),
      },
    },
  },
})
