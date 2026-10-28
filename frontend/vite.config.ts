import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    proxy: {
      '/api': { target: 'http://web:80', changeOrigin: true },
      '/storage': { target: 'http://web:80', changeOrigin: true },
    },
  },
})
