import { priorities } from './support-request'
import type { Priority, Status, SupportRequest } from './support-request'

export const requestSorts = ['newest', 'oldest', 'highest_priority', 'lowest_priority'] as const
export type RequestSort = (typeof requestSorts)[number]

export interface RequestListQuery {
  search: string
  status: Status | ''
  priority: Priority | ''
  sort: RequestSort
  page: number
  pageSize: number
}

export interface RequestMetrics {
  total: number
  open: number
  inProgress: number
  completed: number
}

export interface RequestList {
  items: SupportRequest[]
  total: number
  page: number
  pageSize: number
  metrics: RequestMetrics
}

function normalize(value: string) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

function compareRequests(first: SupportRequest, second: SupportRequest, sort: RequestSort) {
  const byDate = Date.parse(second.createdAt) - Date.parse(first.createdAt)
  const byPriority = priorities.indexOf(second.priority) - priorities.indexOf(first.priority)
  const comparison = {
    newest: byDate,
    oldest: -byDate,
    highest_priority: byPriority || byDate,
    lowest_priority: -byPriority || byDate,
  }[sort]
  return comparison || first.id.localeCompare(second.id)
}

export function selectRequests(requests: readonly SupportRequest[], query: RequestListQuery): RequestList {
  const search = normalize(query.search.trim())
  const matching = requests.filter((request) =>
    (!query.status || request.status === query.status) &&
    (!query.priority || request.priority === query.priority) &&
    (!search || [request.title, request.description, request.customer]
      .some((value) => normalize(value).includes(search)))
  )
  matching.sort((first, second) => compareRequests(first, second, query.sort))

  const page = Math.min(query.page, Math.max(1, Math.ceil(matching.length / query.pageSize)))
  const start = (page - 1) * query.pageSize
  return {
    items: matching.slice(start, start + query.pageSize),
    total: matching.length,
    page,
    pageSize: query.pageSize,
    metrics: {
      total: requests.length,
      open: requests.filter((request) => request.status === 'open').length,
      inProgress: requests.filter((request) => request.status === 'in_progress').length,
      completed: requests.filter((request) => request.status === 'resolved' || request.status === 'closed').length,
    },
  }
}
