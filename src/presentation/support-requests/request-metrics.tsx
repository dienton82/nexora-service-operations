import { CircleCheck, Clock3, Inbox, Layers3 } from 'lucide-react'
import type { RequestMetrics as Metrics } from '../../domain/support-requests/request-list'

const cards = [
  { key: 'total', label: 'Total de solicitudes', icon: Layers3 },
  { key: 'open', label: 'Abiertas', icon: Inbox },
  { key: 'inProgress', label: 'En progreso', icon: Clock3 },
  { key: 'completed', label: 'Resueltas y cerradas', icon: CircleCheck },
] as const

export function RequestMetrics({ metrics }: { metrics: Metrics | undefined }) {
  return (
    <section className="metrics-grid" aria-label="Indicadores de solicitudes">
      {cards.map(({ key, label, icon: Icon }) => (
        <dl className={'metric-card metric-card--' + key} key={key}>
          <dt><Icon size={19} aria-hidden="true" /><span>{label}</span></dt>
          <dd>{metrics ? metrics[key].toLocaleString('es-CO') : '—'}</dd>
        </dl>
      ))}
    </section>
  )
}
