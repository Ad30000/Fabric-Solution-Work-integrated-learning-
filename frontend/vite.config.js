import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:4000',
      // Same as the production rewrite rule: /sitemap.xml -> API sitemap
      '/sitemap.xml': {
        target: 'http://localhost:4000',
        rewrite: () => '/api/sitemap.xml',
      },
    },
  },
  // Vitest (Sprint 3 frontend unit tests) — `npm test`
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    css: false,
  },
})
