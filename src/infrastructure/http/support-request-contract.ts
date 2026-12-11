import * as z from 'zod/mini'
import { requestSorts } from '../../domain/support-requests/request-list'
import { priorities, statuses } from '../../domain/support-requests/support-request'
import type { SupportRequest } from '../../domain/support-requests/support-request'

const prioritySchema = z.enum(priorities)
const statusSchema = z.enum(statuses)
const instantSchema = z.iso.datetime({ offset: true })
const nonemptyText = z.string().check(z.minLength(1))
const positiveInteger = z.int().check(z.positive())

export const requestSchema = z.object({
  id: nonemptyText,
  title: nonemptyText,
  description: nonemptyText,
  customer: nonemptyText,
  priority: prioritySchema,
  status: statusSchema,
  assignedTo: z.optional(nonemptyText),
  createdAt: instantSchema,
  updatedAt: instantSchema,
})

const countSchema = z.int().check(z.nonnegative())
export const requestListSchema = z.object({
  items: z.array(requestSchema),
  total: countSchema,
  page: positiveInteger,
  pageSize: positiveInteger,
  metrics: z.object({
    total: countSchema,
    open: countSchema,
    inProgress: countSchema,
    completed: countSchema,
  }),
})

export const createBodySchema = z.pick(requestSchema, {
  title: true,
  description: true,
  customer: true,
  priority: true,
})

export const updateBodySchema = z.partial(z.strictObject({
  status: statusSchema,
  priority: prioritySchema,
  assignedTo: z.nullable(z.string()),
})).check(z.refine((input) => Object.keys(input).length > 0))

export const listQuerySchema = z.object({
  search: z._default(z.string().check(z.maxLength(120)), ''),
  status: z._default(z.union([statusSchema, z.literal('')]), ''),
  priority: z._default(z.union([prioritySchema, z.literal('')]), ''),
  sort: z._default(z.enum(requestSorts), 'newest'),
  page: z._default(z.pipe(z.coerce.number(), positiveInteger), 1),
  pageSize: z._default(z.pipe(z.coerce.number(), z.int().check(z.minimum(1), z.maximum(50))), 6),
})

export function toSupportRequest({ assignedTo, ...request }: z.infer<typeof requestSchema>): SupportRequest {
  return assignedTo === undefined ? request : { ...request, assignedTo }
}
