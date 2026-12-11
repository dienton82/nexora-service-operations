import type { RequestList, RequestListQuery } from '../../../domain/support-requests/request-list'
import type { CreateRequest, SupportRequest, UpdateRequest } from '../../../domain/support-requests/support-request'

export interface SupportRequestRepository {
  list(query: RequestListQuery, signal?: AbortSignal): Promise<RequestList>
  get(id: string, signal?: AbortSignal): Promise<SupportRequest>
  create(input: CreateRequest): Promise<SupportRequest>
  update(id: string, input: UpdateRequest): Promise<SupportRequest>
}

export type RequestErrorCode = 'validation' | 'not_found' | 'server' | 'network' | 'invalid_response'

export class RequestError extends Error {
  constructor(readonly code: RequestErrorCode, options?: ErrorOptions) {
    super(code, options)
    this.name = 'RequestError'
  }
}
