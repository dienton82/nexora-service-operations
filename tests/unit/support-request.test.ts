import { describe, expect, it } from 'vitest'
import { selectRequests } from '../../src/domain/support-requests/request-list'
import type { RequestListQuery } from '../../src/domain/support-requests/request-list'
import { prepareCreation, prepareUpdate, requestLimits, RequestValidationError } from '../../src/domain/support-requests/support-request'
import type { CreateRequest, SupportRequest, UpdateRequest } from '../../src/domain/support-requests/support-request'

const input: CreateRequest = {
  title: 'Sesión bloqueada', description: 'El inicio de sesión queda pendiente.', customer: 'Taller Imaginario', priority: 'high',
}

const base: SupportRequest = {
  ...input, id: 'NX-1', status: 'open', createdAt: '2026-12-01T13:00:00Z', updatedAt: '2026-12-01T13:00:00Z',
}
const query: RequestListQuery = { search: '', status: '', priority: '', sort: 'newest', page: 1, pageSize: 1 }

describe('reglas de solicitudes', () => {
  it('normaliza la entrada y rechaza contenido compuesto solo por espacios', () => {
    expect(prepareCreation({ ...input, title: '  Sesión bloqueada  ' })).toEqual(input)
    expect(() => prepareCreation({ ...input, description: '   ' })).toThrow(RequestValidationError)
  })

  it('valida los límites de un responsable y permite quitar la asignación', () => {
    expect(prepareUpdate({ status: 'closed', priority: 'critical', assignedTo: '  ' }))
      .toEqual({ status: 'closed', priority: 'critical', assignedTo: null })
    expect(() => prepareUpdate({ status: 'open', priority: 'low', assignedTo: 'X' })).toThrow(RequestValidationError)
  })

  it('devuelve los campos inválidos y su motivo para mostrarlos en el formulario', () => {
    const invalid = { ...input, title: 'x'.repeat(requestLimits.title.max + 1), priority: 'urgent' } as unknown as CreateRequest
    expect(() => prepareCreation(invalid)).toThrowError(expect.objectContaining({
      issues: [{ field: 'title', reason: 'too_long' }, { field: 'priority', reason: 'invalid_option' }],
    }))
  })

  it('rechaza estados o prioridades desconocidos en una actualización', () => {
    const invalid = { status: 'archived', priority: 'urgent', assignedTo: null } as unknown as UpdateRequest
    expect(() => prepareUpdate(invalid)).toThrowError(expect.objectContaining({
      issues: [{ field: 'priority', reason: 'invalid_option' }, { field: 'status', reason: 'invalid_option' }],
    }))
  })

  it('combina búsqueda y filtros antes de ordenar y paginar', () => {
    const items: SupportRequest[] = [
      base,
      { ...base, id: 'NX-2', title: 'RED de la sede', priority: 'critical' },
      { ...base, id: 'NX-3', description: 'Intermitencia de red', priority: 'critical', status: 'closed' },
      { ...base, id: 'NX-4', title: 'Verificación', customer: 'Red Imaginaria', priority: 'low' },
    ]
    const result = selectRequests(items, { ...query, search: 'RÉD', status: 'open', sort: 'highest_priority' })
    expect(result.items.map(({ id }) => id)).toEqual(['NX-2'])
    expect(result.total).toBe(2)
    expect(result.metrics).toEqual({ total: 4, open: 3, inProgress: 0, completed: 1 })
    expect(selectRequests(items, { ...query, search: 'RED', status: 'closed', priority: 'critical' }).items)
      .toEqual([items[2]])
    expect(selectRequests(items, { ...query, search: 'RED', page: 9 }).page).toBe(3)
  })

  it.each([
    ['newest', ['NX-2', 'NX-3', 'NX-4', 'NX-1', 'NX-5']],
    ['oldest', ['NX-1', 'NX-5', 'NX-3', 'NX-4', 'NX-2']],
    ['highest_priority', ['NX-3', 'NX-4', 'NX-5', 'NX-1', 'NX-2']],
    ['lowest_priority', ['NX-2', 'NX-1', 'NX-3', 'NX-4', 'NX-5']],
  ] as const)('ordena con %s y desempata de forma estable antes de paginar', (sort, expected) => {
    const recent = '2026-12-02T13:00:00Z'
    const requests: SupportRequest[] = [
      { ...base, id: 'NX-4', priority: 'critical', createdAt: recent },
      { ...base, id: 'NX-5', priority: 'critical' },
      base,
      { ...base, id: 'NX-2', priority: 'low', createdAt: '2026-12-03T13:00:00Z' },
      { ...base, id: 'NX-3', priority: 'critical', createdAt: recent },
    ]
    const result = selectRequests(requests, { ...query, sort, page: 2, pageSize: 2 })
    expect(result.items.map(({ id }) => id)).toEqual(expected.slice(2, 4))
    expect(result.total).toBe(5)
  })
})
