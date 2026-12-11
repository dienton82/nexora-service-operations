export const demoOperations = ['list', 'get', 'create', 'update'] as const
export const demoStatuses = [400, 404, 500] as const

export type DemoOperation = (typeof demoOperations)[number]
export type DemoStatus = (typeof demoStatuses)[number]

export interface DemoControls {
  getLatency(): number
  setLatency(milliseconds: number): void
  setNextError(operation: DemoOperation, status: DemoStatus): void
  reset(): void
}
