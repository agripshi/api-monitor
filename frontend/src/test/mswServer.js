import { setupServer } from 'msw/node'

// MSW intercepts fetch in Node. Handlers are added per test with server.use(...).
// Unhandled requests fail the test: no test may reach a real network endpoint.
export const server = setupServer()
