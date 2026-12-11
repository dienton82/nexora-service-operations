import { ArrowLeft } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router'
import { Feedback, Loading } from '../shared/feedback'
import { PriorityBadge, StatusBadge } from '../support-requests/request-badges'
import { errorMessage, formatDate } from '../support-requests/request-copy'
import { RequestEditForm } from '../support-requests/request-edit-form'
import { useRequestDetail } from '../support-requests/request-queries'

export function RequestDetailPage() {
  const { requestId = '' } = useParams()
  const location = useLocation()
  const state: unknown = location.state
  const created = typeof state === 'object' && state !== null && 'created' in state && state.created === true
  const result = useRequestDetail(requestId)
  const request = result.data

  return (
    <div className="page-stack detail-page">
      <Link className="back-link" to="/solicitudes"><ArrowLeft size={16} aria-hidden="true" /> Volver a solicitudes</Link>
      {result.isPending && <div className="panel"><Loading>Cargando detalle…</Loading></div>}
      {!request && result.isError && (
        <div className="panel form-panel">
          <h1>Detalle de solicitud</h1>
          <Feedback type="error">{errorMessage(result.error)}</Feedback>
          <button type="button" className="button button--secondary" disabled={result.isFetching}
            onClick={() => void result.refetch()}>Reintentar</button>
        </div>
      )}
      {request && (
        <>
          <div className="page-title">
            <p className="request-id">{request.id}</p>
            <h1>{request.title}</h1>
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={request.status} /><PriorityBadge priority={request.priority} />
            </div>
          </div>
          {created && <Feedback type="success">La solicitud se creó correctamente.</Feedback>}
          <div className="detail-grid">
            <section className="panel form-panel detail-summary" aria-labelledby="details-heading">
              <h2 id="details-heading">Información de la solicitud</h2>
              <p className="request-description">{request.description}</p>
              <dl className="detail-facts">
                <div><dt>Cliente</dt><dd>{request.customer}</dd></div>
                <div><dt>Responsable</dt><dd>{request.assignedTo ?? 'Sin asignar'}</dd></div>
                <div><dt>Fecha de creación</dt><dd><time dateTime={request.createdAt}>{formatDate(request.createdAt, true)}</time></dd></div>
                <div><dt>Última actualización</dt><dd><time dateTime={request.updatedAt}>{formatDate(request.updatedAt, true)}</time></dd></div>
              </dl>
            </section>
            <RequestEditForm key={request.id} request={request} />
          </div>
        </>
      )}
    </div>
  )
}
