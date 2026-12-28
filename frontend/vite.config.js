import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { securityHeaders } from './vite-plugin-security-headers'

export default defineConfig({
  plugins: [react(), securityHeaders()],
  server: { port: 5173 },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          maps: ['leaflet', 'react-leaflet'],
          motion: ['framer-motion'],
        },
      },
    },
  },
})
