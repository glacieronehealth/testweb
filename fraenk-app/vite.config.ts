import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Saves go to server.js (run with --component-dev) during component development.
    proxy: { '/api': process.env.API_TARGET ?? 'http://localhost:8080' },
    allowedHosts: process.env.ALLOWED_HOSTS
      ? process.env.ALLOWED_HOSTS.split(',')
      : undefined,
  },
})
