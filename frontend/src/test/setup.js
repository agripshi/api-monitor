import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Vitest globals are disabled (explicit imports are clearer), so RTL cleanup is registered here.
afterEach(() => {
  cleanup()
})

// jsdom does not implement ResizeObserver, which Recharts' ResponsiveContainer needs.
if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}
