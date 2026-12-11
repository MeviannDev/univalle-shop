import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        catalog: 'catalog.html',
      },
    },
  },
  server: {
    proxy: {
      '/products': 'http://localhost:3000',
      '/tags': 'http://localhost:3000',
      '/search': 'http://localhost:3000',
      '/auth': 'http://localhost:3000',
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
