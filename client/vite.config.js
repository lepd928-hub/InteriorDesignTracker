import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development, React runs on :5173 and forwards /api and /uploads to Express on :5000
const apiTarget = process.env.API_URL || 'http://localhost:5000';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': apiTarget,
      '/uploads': apiTarget,
    },
  },
});
