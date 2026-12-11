import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

function demoWorker(): Plugin {
  const require = createRequire(import.meta.url)
  const fileName = 'mockServiceWorker.js'
  const source = readFileSync(require.resolve('msw/' + fileName))

  return {
    name: 'nexora:demo-worker',
    configureServer(server) {
      server.middlewares.use(server.config.base + fileName, (_request, response) => {
        response.setHeader('Content-Type', 'text/javascript; charset=utf-8')
        response.setHeader('Cache-Control', 'no-cache')
        response.end(source)
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName, source })
    },
  }
}

export default defineConfig(({ command, mode, isPreview }) => {
  const allowDemo = mode === 'demo' || (command === 'serve' && !isPreview && mode !== 'test')

  return {
    define: { __NEXORA_DEMO_ALLOWED__: JSON.stringify(allowDemo) },
    plugins: [react(), tailwindcss(), allowDemo && demoWorker()],
    test: {
      include: ['tests/**/*.test.{ts,tsx}'],
      environment: 'node',
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{ts,tsx}'],
        reporter: ['text', 'html', 'lcov', 'json-summary'],
      },
    },
  }
})
