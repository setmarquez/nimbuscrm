import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  // Only apply the GitHub Pages subpath during production builds so local dev keeps using '/'.
  base: process.env.NODE_ENV === 'production' ? '/nimbuscrm/' : '/',
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: Number(process.env.PORT) || 5173,
  },
})
