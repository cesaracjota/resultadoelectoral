import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    proxy: {
      '/api-onpe': {
        target: 'https://resultadoelectoral.onpe.gob.pe',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api-onpe/, '/presentacion-backend/resumen-general'),
        secure: false,
        headers: {
          'Referer': 'https://resultadoelectoral.onpe.gob.pe/main/resumen',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Safari/537.36'
        }
      },
    },
  },
})
