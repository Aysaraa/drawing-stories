import { defineConfig } from 'vitest/config'
import path from 'node:path'

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['tests/unit/**/*.test.ts', 'tests/unit/**/*.test.tsx'],
    // setup.ts uses dotenv to load .env.local before any test modules are imported
    setupFiles: ['tests/unit/setup.ts'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
      // 'server-only' throws at import time in a browser/test environment.
      // Mock it as a no-op so server modules can be unit-tested in Node.
      'server-only': path.resolve(__dirname, 'tests/unit/__mocks__/server-only.ts'),
    },
  },
})
