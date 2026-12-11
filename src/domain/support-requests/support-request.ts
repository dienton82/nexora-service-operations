export const priorities = ['low', 'medium', 'high', 'critical'] as const
export const statuses = ['open', 'in_progress', 'resolved', 'closed'] as const

export type Priority = (typeof priorities)[number]
export type Status = (typeof statuses)[number]

export interface SupportRequest {
  id: string
  title: string
  description: string
  customer: string
  priority: Priority
  status: Status
  assignedTo?: string
  createdAt: string
  updatedAt: string
}

export interface CreateRequest {
  title: string
  description: string
  customer: string
  priority: Priority
}

export interface UpdateRequest {
  status: Status
  priority: Priority
  assignedTo: string | null
}

export const requestLimits = {
  title: { min: 4, max: 100 },
  description: { min: 12, max: 2000 },
  customer: { min: 2, max: 80 },
  assignedTo: { min: 2, max: 80 },
}

type LengthField = keyof typeof requestLimits
export type RequestIssue =
  | { field: LengthField; reason: 'too_short' | 'too_long' }
  | { field: 'priority' | 'status'; reason: 'invalid_option' }

export class RequestValidationError extends Error {
  constructor(readonly issues: RequestIssue[]) {
    super('Invalid support request')
    this.name = 'RequestValidationError'
  }
}

export function isPriority(value: string): value is Priority {
  return priorities.some((priority) => priority === value)
}

export function isStatus(value: string): value is Status {
  return statuses.some((status) => status === value)
}

function validateLength(field: LengthField, value: string): RequestIssue[] {
  const { min, max } = requestLimits[field]
  if (value.length < min) return [{ field, reason: 'too_short' }]
  if (value.length > max) return [{ field, reason: 'too_long' }]
  return []
}

export function prepareCreation(input: CreateRequest): CreateRequest {
  const request = {
    title: input.title.trim(),
    description: input.description.trim(),
    customer: input.customer.trim(),
    priority: input.priority,
  }
  const issues = [
    ...validateLength('title', request.title),
    ...validateLength('description', request.description),
    ...validateLength('customer', request.customer),
  ]
  if (!isPriority(request.priority)) issues.push({ field: 'priority', reason: 'invalid_option' })
  if (issues.length) throw new RequestValidationError(issues)
  return request
}

export function prepareUpdate(input: UpdateRequest): UpdateRequest {
  const assignedTo = input.assignedTo?.trim() || null
  const issues = assignedTo ? validateLength('assignedTo', assignedTo) : []
  if (!isPriority(input.priority)) issues.push({ field: 'priority', reason: 'invalid_option' })
  if (!isStatus(input.status)) issues.push({ field: 'status', reason: 'invalid_option' })
  if (issues.length) throw new RequestValidationError(issues)
  return { status: input.status, priority: input.priority, assignedTo }
}
