import { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { AppShell } from './layout/app-shell'
import { RequestListPage } from './routes/request-list-page'
import { TooltipProvider } from './shared/tooltip'

const RequestCreatePage = lazy(async () => ({ default: (await import('./routes/request-create-page')).RequestCreatePage }))
const RequestDetailPage = lazy(async () => ({ default: (await import('./routes/request-detail-page')).RequestDetailPage }))

export function App() {
  return (
    <TooltipProvider>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/solicitudes" element={<RequestListPage />} />
          <Route path="/solicitudes/nueva" element={<RequestCreatePage />} />
          <Route path="/solicitudes/:requestId" element={<RequestDetailPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/solicitudes" replace />} />
      </Routes>
    </TooltipProvider>
  )
}
