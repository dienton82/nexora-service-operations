import * as z from 'zod/mini'
import type { DemoControls, DemoOperation, DemoStatus } from '../../application/support-requests/ports/demo-controls'
import type { SupportRequest } from '../../domain/support-requests/support-request'
import { readStoredValue, writeStoredValue } from '../../shared/storage'
import { requestSchema, toSupportRequest } from '../http/support-request-contract'
import { createDemoSeed } from './demo-seed'

const storageKey = 'nexora.demo.requests.v1'
const initialLatency = 350
const storedRequestsSchema = z.array(requestSchema)

export function createDemoStore(persist = true) {
  let storageAvailable = persist

  function read() {
    if (!storageAvailable) return undefined
    const parsed = storedRequestsSchema.safeParse(readStoredValue(storageKey))
    return parsed.success ? parsed.data.map(toSupportRequest) : undefined
  }

  let requests = read() ?? createDemoSeed()
  let latency = initialLatency
  let nextError: { operation: DemoOperation; status: DemoStatus } | undefined

  function replace(next: SupportRequest[]) {
    requests = next
    if (storageAvailable) storageAvailable = writeStoredValue(storageKey, next)
  }

  replace(requests)

  return {
    list: () => read() ?? requests,
    replace,
    takeError(operation: DemoOperation) {
      if (nextError?.operation !== operation) return undefined
      const status = nextError.status
      nextError = undefined
      return status
    },
    controls: {
      getLatency: () => latency,
      setLatency(milliseconds) { latency = milliseconds },
      setNextError(operation, status) { nextError = { operation, status } },
      reset() {
        replace(createDemoSeed())
        latency = initialLatency
        nextError = undefined
      },
    } satisfies DemoControls,
  }
}

export type DemoStore = ReturnType<typeof createDemoStore>
