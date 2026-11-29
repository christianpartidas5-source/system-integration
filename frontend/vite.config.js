import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev: React runs on :5173 and forwards /api to XAMPP, so the session cookie stays same-origin.
// Change "aplaylumina" below if your folder in htdocs has a different name.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api/, '/aplaylumina/api'),
      },
    },
  },
});
