import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  // Relative base: the app works from whatever folder index.html is served from.
  base: './',
  build: {
    outDir: process.env.VITE_OUT_DIR ?? 'dist',
    emptyOutDir: true,
  },
  publicDir: process.env.VITE_PUBLIC_DIR ?? 'public',
  plugins: [react()],
  test: {
    // Pure logic only (no DOM needed).
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
  server: {
    // Saves go to server.js (run with --component-dev) during component development.
    proxy: { '/api': process.env.API_TARGET ?? 'http://localhost:8080' },
    allowedHosts: process.env.ALLOWED_HOSTS
      ? process.env.ALLOWED_HOSTS.split(',')
      : undefined,
  },
})
