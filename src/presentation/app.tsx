import { Navigate, Route, Routes } from 'react-router'
import { AppShell } from './layout/app-shell'
import { RequestCreatePage } from './routes/request-create-page'
import { RequestDetailPage } from './routes/request-detail-page'
import { RequestListPage } from './routes/request-list-page'
import { TooltipProvider } from './shared/tooltip'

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
