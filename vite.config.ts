import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// VITE_BASE dipakai untuk GitHub Pages (project page butuh awalan /surat/).
// Kosong = "/" sehingga Netlify / hosting root tetap bekerja.
const base = process.env.VITE_BASE ?? '/'

export default defineConfig({
  base,
  plugins: [react()],
  server: {
    port: 5173,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          supabase: ['@supabase/supabase-js'],
        },
      },
    },
  },
})
