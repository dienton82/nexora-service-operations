import { ArrowUpRight, ChevronLeft, ChevronRight, Inbox } from 'lucide-react'
import { Link } from 'react-router'
import type { RequestList } from '../../domain/support-requests/request-list'
import { PriorityBadge, StatusBadge } from './request-badges'
import { formatDate } from './request-copy'

export function RequestTable({ data, updating, onPageChange }: {
  data: RequestList
  updating: boolean
  onPageChange: (page: number) => void
}) {
  if (!data.items.length) {
    return (
      <div className="empty-state" role="status" aria-busy={updating}>
        <span className="empty-icon"><Inbox size={24} aria-hidden="true" /></span>
        <h3>Sin solicitudes para mostrar</h3>
        <p>Prueba con otra búsqueda o ajusta los filtros.</p>
      </div>
    )
  }

  const pages = Math.max(1, Math.ceil(data.total / data.pageSize))
  const start = (data.page - 1) * data.pageSize + 1
  const end = start + data.items.length - 1
  const range = start === end ? String(start) : start + '–' + end
  const count = data.total + (data.total === 1 ? ' solicitud' : ' solicitudes')

  return (
    <div aria-busy={updating}>
      <table className="request-table" role="table">
        <caption className="sr-only">Solicitudes de soporte</caption>
        <thead role="rowgroup">
          <tr role="row">
            <th scope="col" role="columnheader">Solicitud</th>
            <th scope="col" role="columnheader">Cliente</th>
            <th scope="col" role="columnheader">Estado</th>
            <th scope="col" role="columnheader">Prioridad</th>
            <th scope="col" role="columnheader">Fecha de creación</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {data.items.map((request) => (
            <tr key={request.id} role="row">
              <td className="request-cell" role="cell">
                <Link className="request-link" to={'/solicitudes/' + encodeURIComponent(request.id)}>
                  <span>{request.title}</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
                <span className="request-id">{request.id}</span>
              </td>
              <td className="customer-cell" role="cell">{request.customer}</td>
              <td className="status-cell" role="cell"><StatusBadge status={request.status} /></td>
              <td className="priority-cell" role="cell"><PriorityBadge priority={request.priority} /></td>
              <td className="date-cell" role="cell"><time dateTime={request.createdAt}>{formatDate(request.createdAt)}</time></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="table-footer">
        <p role="status">{updating ? 'Actualizando resultados…' : range + ' de ' + count}</p>
        <nav aria-label="Paginación de solicitudes" className="pagination">
          <button type="button" className="icon-button" aria-label="Página anterior"
            disabled={updating || data.page <= 1} onClick={() => onPageChange(data.page - 1)}>
            <ChevronLeft size={17} aria-hidden="true" />
          </button>
          <span>Página {data.page} de {pages}</span>
          <button type="button" className="icon-button" aria-label="Página siguiente"
            disabled={updating || data.page >= pages} onClick={() => onPageChange(data.page + 1)}>
            <ChevronRight size={17} aria-hidden="true" />
          </button>
        </nav>
      </div>
    </div>
  )
}
