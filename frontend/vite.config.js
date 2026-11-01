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
    // `npm run test:coverage` (CI) fails if coverage drops below these
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{js,jsx}'],
      exclude: ['src/**/__tests__/**', 'src/test/**', 'src/main.jsx'],
      thresholds: { statements: 60, branches: 48, functions: 57, lines: 60 },
    },
  },
})

// References (Sprint 4 updates)
//
// Title: Server Options (server.proxy) | Vite
// Author: Vite (VoidZero Inc. and contributors)
// Date: (N/A)
// Version: Vite 8.1.1
// Availability: https://vite.dev/config/server-options
//
// Title: Static Site Redirects and Rewrites – Render Docs
// Author: Render
// Date: (N/A)
// Version: (N/A)
// Availability: https://render.com/docs/redirects-rewrites
