import { defineConfig } from '@playwright/test'

// E2E tests run against the production build served by `vite preview` in MOCK mode
// (no backend needed). A separate port and `preview` (not `dev`) leave the developer's
// `npm run dev` server on 5173 untouched.
// The browser is the Microsoft Edge installed on the machine: no browser download needed.
const PORT = 5199

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.js',
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: 'msedge',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npx vite build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: { VITE_DATA_SOURCE: 'mock', VITE_MOCK_LATENCY_MS: '0', VITE_MOCK_FAILURE_RATE: '0' },
  },
})
