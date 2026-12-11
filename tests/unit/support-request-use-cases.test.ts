import { describe, expect, it, vi } from 'vitest'
import { createSupportRequestUseCases } from '../../src/application/support-requests/use-cases/support-request-use-cases'
import { RequestError } from '../../src/application/support-requests/ports/support-request-repository'
import type { SupportRequestRepository } from '../../src/application/support-requests/ports/support-request-repository'
import type { RequestListQuery } from '../../src/domain/support-requests/request-list'
import { RequestValidationError } from '../../src/domain/support-requests/support-request'

function fixture() {
  const repository = {
    list: vi.fn<SupportRequestRepository['list']>(),
    get: vi.fn<SupportRequestRepository['get']>(),
    create: vi.fn<SupportRequestRepository['create']>(),
    update: vi.fn<SupportRequestRepository['update']>(),
  }
  return { repository, useCases: createSupportRequestUseCases(repository) }
}

describe('casos de uso de solicitudes', () => {
  it('propaga la misma señal de cancelación al listar y consultar', async () => {
    const { repository, useCases } = fixture()
    const { signal } = new AbortController()
    const query: RequestListQuery = { search: '', status: '', priority: '', sort: 'newest', page: 1, pageSize: 6 }
    await useCases.list(query, signal)
    await useCases.get('NX-1000', signal)
    expect(repository.list).toHaveBeenCalledWith(query, signal)
    expect(repository.get).toHaveBeenCalledWith('NX-1000', signal)
  })

  it('rechaza una creación inválida antes de consultar el puerto', async () => {
    const { repository, useCases } = fixture()
    await expect(useCases.create({ title: '', description: '', customer: '', priority: 'low' }))
      .rejects.toBeInstanceOf(RequestValidationError)
    expect(repository.create).not.toHaveBeenCalled()
  })

  it('normaliza una actualización, propaga el fallo y no reintenta', async () => {
    const { repository, useCases } = fixture()
    const failure = new RequestError('server')
    repository.update.mockRejectedValueOnce(failure)

    await expect(useCases.update('NX-1000', { status: 'resolved', priority: 'medium', assignedTo: '  Mesa de ayuda  ' }))
      .rejects.toBe(failure)
    expect(repository.update).toHaveBeenCalledExactlyOnceWith('NX-1000', {
      status: 'resolved', priority: 'medium', assignedTo: 'Mesa de ayuda',
    })
  })
})
