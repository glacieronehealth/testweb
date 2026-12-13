import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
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
