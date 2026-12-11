import { setupWorker } from 'msw/browser'
import { createDemoStore } from './demo-store'
import { createMockHandlers } from './handlers'

export async function startDemo() {
  const store = createDemoStore()
  const worker = setupWorker(...createMockHandlers(store))
  await worker.start({
    serviceWorker: { url: import.meta.env.BASE_URL + 'mockServiceWorker.js' },
    onUnhandledRequest: 'bypass',
    quiet: true,
  })
  return store.controls
}
