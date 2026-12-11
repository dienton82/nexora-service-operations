import { ArrowDown, ArrowUp, ChevronsUp, Circle, CircleCheck, Clock3, LockKeyhole, Minus } from 'lucide-react'
import type { Priority, Status } from '../../domain/support-requests/support-request'
import { priorityLabels, statusLabels } from './request-copy'

const statusIcons = { open: Circle, in_progress: Clock3, resolved: CircleCheck, closed: LockKeyhole }
export const priorityIcons = { low: ArrowDown, medium: Minus, high: ArrowUp, critical: ChevronsUp }

export function StatusBadge({ status }: { status: Status }) {
  const Icon = statusIcons[status]
  return (
    <span className={'status-badge status-badge--' + status}>
      <Icon size={13} aria-hidden="true" />{statusLabels[status]}
    </span>
  )
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const Icon = priorityIcons[priority]
  return (
    <span className={'priority-badge priority-badge--' + priority}>
      <Icon size={15} aria-hidden="true" />{priorityLabels[priority]}
    </span>
  )
}
