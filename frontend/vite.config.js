import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev server on port 5173. Every /api request is forwarded to the Express
// backend on port 3001, so the frontend code can simply call "/api/...".
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
});
