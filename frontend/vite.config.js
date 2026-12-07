import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/  ·  https://vitest.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react()],
    server: {
      port: Number(env.DEV_PORT ?? 5173),
      // Test coverage reports are generated inside the project: don't trigger reloads for them.
      watch: { ignored: ['**/coverage/**'] },
      // Forwards /api calls to the Spring Boot backend (used from M5, harmless before).
      proxy: {
        '/api': {
          target: env.API_PROXY_TARGET ?? 'http://localhost:8080',
          changeOrigin: true,
          // The browser sees the proxy as same-origin: don't forward Origin, so Spring's CORS check
          // (which only allows http://localhost:5173) doesn't reject POST/PATCH/DELETE from other dev ports.
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => proxyReq.removeHeader('origin'))
          },
        },
      },
    },
    test: {
      environment: 'jsdom',
      // Unit tests always use the mock adapter, even if .env.local selects the real API.
      env: { VITE_DATA_SOURCE: 'mock' },
      setupFiles: ['./src/test/setup.js'],
      css: { modules: { classNameStrategy: 'non-scoped' } },
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{js,jsx}'],
        exclude: ['src/main.jsx', 'src/test/**', '**/*.test.{js,jsx}'],
      },
    },
  }
})
