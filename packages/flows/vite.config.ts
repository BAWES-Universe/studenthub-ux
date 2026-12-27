import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Relative base: every asset path is relative to index.html, so the same build works at
// the GitHub Pages root (/studenthub-ux/) and under any preview folder (/studenthub-ux/pr-<N>/).
// Routing uses the URL hash (#/gpt, #/grok-bot, #/muse), so no server rewrite rules are needed.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  define: {
    __GIT_SHA__: JSON.stringify(process.env.VITE_GIT_SHA || 'dev'),
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    // Two pages: the start page with the looks, and app/, the shared StudentHub design with its own styles.
    rollupOptions: { input: { main: 'index.html', app: 'app/index.html' } },
  },
});
