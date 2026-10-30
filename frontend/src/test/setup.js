import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { server } from './mswServer.js'

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))

// Vitest globals are disabled (explicit imports are clearer), so RTL cleanup is registered here.
afterEach(() => {
  cleanup()
  server.resetHandlers()
})

afterAll(() => server.close())

// jsdom does not implement ResizeObserver, which Recharts' ResponsiveContainer needs.
if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}
