import { z } from 'zod'
import { requestSorts } from '../../domain/support-requests/request-list'
import { priorities, statuses } from '../../domain/support-requests/support-request'
import type { SupportRequest } from '../../domain/support-requests/support-request'

const prioritySchema = z.enum(priorities)
const statusSchema = z.enum(statuses)
const instantSchema = z.iso.datetime({ offset: true })

export const requestSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  customer: z.string().min(1),
  priority: prioritySchema,
  status: statusSchema,
  assignedTo: z.string().min(1).optional(),
  createdAt: instantSchema,
  updatedAt: instantSchema,
})

const countSchema = z.number().int().nonnegative()
export const requestListSchema = z.object({
  items: z.array(requestSchema),
  total: countSchema,
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  metrics: z.object({
    total: countSchema,
    open: countSchema,
    inProgress: countSchema,
    completed: countSchema,
  }),
})

export const createBodySchema = requestSchema.pick({
  title: true,
  description: true,
  customer: true,
  priority: true,
})

export const updateBodySchema = z.strictObject({
  status: statusSchema,
  priority: prioritySchema,
  assignedTo: z.string().nullable(),
}).partial().refine((input) => Object.keys(input).length > 0)

export const listQuerySchema = z.object({
  search: z.string().max(120).default(''),
  status: z.union([statusSchema, z.literal('')]).default(''),
  priority: z.union([prioritySchema, z.literal('')]).default(''),
  sort: z.enum(requestSorts).default('newest'),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(6),
})

export function toSupportRequest({ assignedTo, ...request }: z.infer<typeof requestSchema>): SupportRequest {
  return assignedTo === undefined ? request : { ...request, assignedTo }
}
