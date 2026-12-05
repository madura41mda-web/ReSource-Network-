import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    allowedHosts: ['terminal.local'],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (/three|@react-three/.test(id)) return 'three';
          if (/recharts|d3-|victory-vendor/.test(id)) return 'recharts';
          if (/motion|framer/.test(id)) return 'motion';
          if (/react|scheduler/.test(id)) return 'react';
        },
      },
    },
  },
})
