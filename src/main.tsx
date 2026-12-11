import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { createSupportRequestUseCases } from './application/support-requests/use-cases/support-request-use-cases'
import { createRestSupportRequestRepository } from './infrastructure/http/rest-support-request-repository'
import { App } from './presentation/app'
import { RequestProvider } from './presentation/support-requests/request-context'
import './styles.css'

const container = document.getElementById('root')
if (!container) throw new Error('Missing root element')
const root = createRoot(container)

async function bootstrap() {
  const useDemo = import.meta.env.VITE_DEMO_MODE === 'true' ||
    (import.meta.env.VITE_DEMO_MODE !== 'false' && (import.meta.env.DEV || import.meta.env.MODE === 'demo'))
  const demo = useDemo ? await (await import('./infrastructure/mocks/browser')).startDemo() : undefined
  const apiUrl = useDemo ? '' : import.meta.env.VITE_API_BASE_URL ?? ''
  const requests = createSupportRequestUseCases(createRestSupportRequestRepository(apiUrl))
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 15_000, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  })

  root.render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <RequestProvider services={{ requests, demo }}>
          <BrowserRouter basename={import.meta.env.BASE_URL}>
            <App />
          </BrowserRouter>
        </RequestProvider>
      </QueryClientProvider>
    </StrictMode>,
  )
}

void bootstrap().catch(() => {
  root.render(
    <main className="startup-error" role="alert">
      <h1>No se pudo iniciar NEXORA</h1>
      <p>Abre la aplicación desde localhost o una conexión HTTPS y vuelve a cargar la página.</p>
      <button className="button button--primary" type="button" onClick={() => window.location.reload()}>Recargar</button>
    </main>,
  )
})
