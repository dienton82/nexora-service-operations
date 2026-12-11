import { requestSorts } from '../../domain/support-requests/request-list'
import { priorities, statuses } from '../../domain/support-requests/support-request'
import { priorityIcons } from './request-badges'
import { priorityLabels, sortLabels, statusLabels } from './request-copy'

export const priorityOptions = priorities.map((value) => ({
  value,
  label: priorityLabels[value],
  icon: priorityIcons[value],
  tone: value,
}))

export const statusOptions = statuses.map((value) => ({ value, label: statusLabels[value] }))
export const sortOptions = requestSorts.map((value) => ({ value, label: sortLabels[value] }))

export const statusFilterOptions = [{ value: '', label: 'Todos' } as const, ...statusOptions]
export const priorityFilterOptions = [{ value: '', label: 'Todas' } as const, ...priorityOptions]
