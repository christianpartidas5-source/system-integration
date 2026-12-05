import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Dev: React runs on :5173 and forwards /api to XAMPP, so the session cookie stays same-origin.
// The URL path of the project is detected automatically from where the folder sits inside "htdocs",
// e.g. C:\xampp\htdocs\aplaylumina  ->  /aplaylumina   (nested folders work too).
const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..').replace(/\\/g, '/');
const at = projectDir.toLowerCase().lastIndexOf('/htdocs/');
const urlPath = at >= 0 ? projectDir.slice(at + '/htdocs'.length) : '/' + path.basename(projectDir);
const prefix = urlPath.split('/').map(encodeURIComponent).join('/');

export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost',
        changeOrigin: true,
        rewrite: (p) => prefix + p,
      },
    },
  },
});
