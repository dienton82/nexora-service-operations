import { Plus, RefreshCw } from 'lucide-react'
import { Link } from 'react-router'
import { Feedback, Loading } from '../shared/feedback'
import { Tooltip } from '../shared/tooltip'
import { errorMessage } from '../support-requests/request-copy'
import { RequestFilters } from '../support-requests/request-filters'
import { RequestMetrics } from '../support-requests/request-metrics'
import { useRequestList } from '../support-requests/request-queries'
import { RequestTable } from '../support-requests/request-table'
import { useRequestFilters } from '../support-requests/use-request-filters'

export function RequestListPage() {
  const { filters, query, changeFilters, setPage } = useRequestFilters()
  const result = useRequestList(query)

  return (
    <div className="page-stack">
      <section className="dashboard-hero">
        <div className="hero-art" aria-hidden="true"><i /><i /><i /><i /></div>
        <div className="hero-copy">
          <p>Operaciones de soporte</p>
          <h1>Solicitudes de soporte</h1>
          <span>Seguimiento de incidencias y atención a clientes.</span>
        </div>
        <Link className="button button--primary hero-action" to="/solicitudes/nueva">
          <Plus size={18} aria-hidden="true" /> Nueva solicitud
        </Link>
      </section>
      <RequestMetrics metrics={result.data?.metrics} />
      <section className="panel list-panel" aria-labelledby="request-list-heading">
        <div className="list-heading">
          <h2 id="request-list-heading">Registro de solicitudes</h2>
          <Tooltip label="Actualizar listado">
            <button type="button" className="icon-button" aria-label="Actualizar listado"
              disabled={result.isFetching} onClick={() => void result.refetch()}>
              <RefreshCw size={16} aria-hidden="true" />
            </button>
          </Tooltip>
        </div>
        <RequestFilters filters={filters} onChange={changeFilters} />
        {result.isPending && <Loading>Cargando solicitudes…</Loading>}
        {result.isError && (
          <div className="list-feedback">
            <Feedback type="error">{errorMessage(result.error)}</Feedback>
            <button className="button button--secondary" type="button" disabled={result.isFetching}
              onClick={() => void result.refetch()}>Reintentar</button>
          </div>
        )}
        {result.data && <RequestTable data={result.data} updating={result.isFetching} onPageChange={setPage} />}
      </section>
    </div>
  )
}
