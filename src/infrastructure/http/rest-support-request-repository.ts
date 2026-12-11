import type { ZodMiniType } from 'zod/mini'
import { RequestError } from '../../application/support-requests/ports/support-request-repository'
import type { SupportRequestRepository } from '../../application/support-requests/ports/support-request-repository'
import { requestListSchema, requestSchema, toSupportRequest } from './support-request-contract'

export function createRestSupportRequestRepository(baseUrl: string): SupportRequestRepository {
  const resource = baseUrl.replace(/\/+$/, '') + '/support-requests'

  async function request<T>(url: string, schema: ZodMiniType<T>, init?: RequestInit) {
    let response: Response
    try {
      response = await fetch(url, init)
    } catch (cause) {
      init?.signal?.throwIfAborted()
      throw new RequestError('network', { cause })
    }

    if (!response.ok) {
      if (response.status === 404) throw new RequestError('not_found')
      throw new RequestError(response.status >= 500 ? 'server' : 'validation')
    }

    let data: unknown
    try {
      data = await response.json()
    } catch (cause) {
      init?.signal?.throwIfAborted()
      throw new RequestError('invalid_response', { cause })
    }
    const parsed = schema.safeParse(data)
    if (!parsed.success) throw new RequestError('invalid_response', { cause: parsed.error })
    return parsed.data
  }

  const body = (method: 'POST' | 'PATCH', input: object): RequestInit => ({
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const detailUrl = (id: string) => resource + '/' + encodeURIComponent(id)

  return {
    async list(query, signal) {
      const params = new URLSearchParams({
        search: query.search,
        status: query.status,
        priority: query.priority,
        sort: query.sort,
        page: String(query.page),
        pageSize: String(query.pageSize),
      })
      const result = await request(resource + '?' + params, requestListSchema, { signal: signal ?? null })
      return { ...result, items: result.items.map(toSupportRequest) }
    },
    async get(id, signal) {
      return toSupportRequest(await request(detailUrl(id), requestSchema, { signal: signal ?? null }))
    },
    async create(input) {
      return toSupportRequest(await request(resource, requestSchema, body('POST', input)))
    },
    async update(id, input) {
      return toSupportRequest(await request(detailUrl(id), requestSchema, body('PATCH', input)))
    },
  }
}
