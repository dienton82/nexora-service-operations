import { createContext, useContext } from 'react'
import type { PropsWithChildren } from 'react'
import type { DemoControls } from '../../application/support-requests/ports/demo-controls'
import type { SupportRequestUseCases } from '../../application/support-requests/use-cases/support-request-use-cases'

interface RequestServices {
  requests: SupportRequestUseCases
  demo: DemoControls | undefined
}

const RequestContext = createContext<RequestServices | null>(null)

export function RequestProvider({ children, services }: PropsWithChildren<{ services: RequestServices }>) {
  return <RequestContext.Provider value={services}>{children}</RequestContext.Provider>
}

export function useRequestServices() {
  const services = useContext(RequestContext)
  if (!services) throw new Error('RequestProvider is required')
  return services
}
