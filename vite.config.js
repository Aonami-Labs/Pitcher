import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Pitcher runs fully client-side — no backend, no proxy, no secrets.
export default defineConfig({
  plugins: [react()],
  server: { port: 5176 },
})
