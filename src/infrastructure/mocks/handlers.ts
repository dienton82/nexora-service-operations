import { delay, http, HttpResponse } from 'msw'
import type { DemoOperation } from '../../application/support-requests/ports/demo-controls'
import { selectRequests } from '../../domain/support-requests/request-list'
import { prepareCreation, prepareUpdate, RequestValidationError } from '../../domain/support-requests/support-request'
import type { SupportRequest } from '../../domain/support-requests/support-request'
import { createBodySchema, listQuerySchema, updateBodySchema } from '../http/support-request-contract'
import type { DemoStore } from './demo-store'

function errorResponse(status: 400 | 404 | 500) {
  const code = { 400: 'validation', 404: 'not_found', 500: 'server' }[status]
  return HttpResponse.json({ code }, { status })
}

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json()
  } catch {
    return undefined
  }
}

export function createMockHandlers(store: DemoStore, origin = '') {
  const resource = origin + '/support-requests'
  const detail = resource + '/:id'

  async function simulate(operation: DemoOperation) {
    const error = store.takeError(operation)
    await delay(store.controls.getLatency())
    return error ? errorResponse(error) : undefined
  }

  return [
    http.get(resource, async ({ request }) => {
      const failure = await simulate('list')
      if (failure) return failure
      const query = listQuerySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams))
      if (!query.success) return errorResponse(400)
      return HttpResponse.json(selectRequests(store.list(), query.data))
    }),
    http.get(detail, async ({ params }) => {
      const failure = await simulate('get')
      if (failure) return failure
      const request = store.list().find((item) => item.id === params.id)
      return request ? HttpResponse.json(request) : errorResponse(404)
    }),
    http.post(resource, async ({ request }) => {
      const failure = await simulate('create')
      if (failure) return failure
      const body = createBodySchema.safeParse(await readJson(request))
      if (!body.success) return errorResponse(400)
      try {
        const input = prepareCreation(body.data)
        const existing = store.list()
        const nextId = Math.max(1048, ...existing.map(({ id }) => Number(id.slice(3)) || 0)) + 1
        const timestamp = new Date().toISOString()
        const created: SupportRequest = {
          ...input, id: 'NX-' + nextId, status: 'open', createdAt: timestamp, updatedAt: timestamp,
        }
        store.replace([created, ...existing])
        return HttpResponse.json(created, { status: 201 })
      } catch (error) {
        if (error instanceof RequestValidationError) return errorResponse(400)
        throw error
      }
    }),
    http.patch(detail, async ({ params, request }) => {
      const failure = await simulate('update')
      if (failure) return failure
      const body = updateBodySchema.safeParse(await readJson(request))
      if (!body.success) return errorResponse(400)
      const existing = store.list()
      const current = existing.find((item) => item.id === params.id)
      if (!current) return errorResponse(404)
      try {
        const { assignedTo, ...fields } = current
        const input = prepareUpdate({
          status: body.data.status ?? current.status,
          priority: body.data.priority ?? current.priority,
          assignedTo: body.data.assignedTo === undefined ? assignedTo ?? null : body.data.assignedTo,
        })
        const updated: SupportRequest = {
          ...fields,
          status: input.status,
          priority: input.priority,
          updatedAt: new Date().toISOString(),
          ...(input.assignedTo === null ? {} : { assignedTo: input.assignedTo }),
        }
        store.replace(existing.map((item) => item.id === updated.id ? updated : item))
        return HttpResponse.json(updated)
      } catch (error) {
        if (error instanceof RequestValidationError) return errorResponse(400)
        throw error
      }
    }),
  ]
}
