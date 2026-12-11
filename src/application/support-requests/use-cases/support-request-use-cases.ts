import type { RequestListQuery } from '../../../domain/support-requests/request-list'
import { prepareCreation, prepareUpdate } from '../../../domain/support-requests/support-request'
import type { CreateRequest, UpdateRequest } from '../../../domain/support-requests/support-request'
import type { SupportRequestRepository } from '../ports/support-request-repository'

export function createSupportRequestUseCases(repository: SupportRequestRepository) {
  return {
    list: (query: RequestListQuery, signal?: AbortSignal) => repository.list(query, signal),
    get: (id: string, signal?: AbortSignal) => repository.get(id, signal),
    create: async (input: CreateRequest) => repository.create(prepareCreation(input)),
    update: async (id: string, input: UpdateRequest) => repository.update(id, prepareUpdate(input)),
  }
}

export type SupportRequestUseCases = ReturnType<typeof createSupportRequestUseCases>
