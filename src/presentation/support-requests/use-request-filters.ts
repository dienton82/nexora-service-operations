import { useEffect, useState } from 'react'
import * as z from 'zod/mini'
import { requestSorts } from '../../domain/support-requests/request-list'
import type { RequestListQuery } from '../../domain/support-requests/request-list'
import { priorities, statuses } from '../../domain/support-requests/support-request'
import { readStoredValue, writeStoredValue } from '../../shared/storage'

const key = 'nexora.request.filters.v1'
const filterSchema = z.object({
  search: z.catch(z.string().check(z.maxLength(120)), ''),
  status: z.catch(z.union([z.enum(statuses), z.literal('')]), ''),
  priority: z.catch(z.union([z.enum(priorities), z.literal('')]), ''),
  sort: z.catch(z.enum(requestSorts), 'newest'),
})

export type RequestFilters = z.infer<typeof filterSchema>
export const defaultFilters: RequestFilters = { search: '', status: '', priority: '', sort: 'newest' }

export function useRequestFilters() {
  const [filters, setFilters] = useState(() => filterSchema.safeParse(readStoredValue(key)).data ?? defaultFilters)
  const [search, setSearch] = useState(filters.search)
  const [page, setPage] = useState(1)

  useEffect(() => {
    writeStoredValue(key, filters)
  }, [filters])

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(filters.search), 250)
    return () => window.clearTimeout(timer)
  }, [filters.search])

  function changeFilters(next: RequestFilters) {
    setFilters(next)
    setPage(1)
  }

  const query: RequestListQuery = { ...filters, search, page, pageSize: 6 }
  return { filters, query, setPage, changeFilters }
}
