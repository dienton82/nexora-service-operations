import { RequestError } from '../../application/support-requests/ports/support-request-repository'
import { requestLimits } from '../../domain/support-requests/support-request'
import type { Priority, RequestIssue, Status } from '../../domain/support-requests/support-request'
import type { RequestSort } from '../../domain/support-requests/request-list'

export const statusLabels: Record<Status, string> = {
  open: 'Abierta',
  in_progress: 'En progreso',
  resolved: 'Resuelta',
  closed: 'Cerrada',
}

export const priorityLabels: Record<Priority, string> = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
  critical: 'Crítica',
}

export const sortLabels: Record<RequestSort, string> = {
  newest: 'Más recientes',
  oldest: 'Más antiguas',
  highest_priority: 'Mayor prioridad',
  lowest_priority: 'Menor prioridad',
}

export function errorMessage(error: unknown) {
  if (error instanceof RequestError) {
    return {
      validation: 'La API rechazó los datos. Revisa los campos e inténtalo de nuevo.',
      not_found: 'La solicitud ya no está disponible.',
      server: 'El servicio no pudo completar la operación. Inténtalo de nuevo.',
      network: 'Se interrumpió la conexión. Comprueba tu red e inténtalo de nuevo.',
      invalid_response: 'El servicio envió una respuesta inesperada. Inténtalo de nuevo.',
    }[error.code]
  }
  return 'Ocurrió un error inesperado. Inténtalo de nuevo.'
}

export function validationMessage(issue: RequestIssue) {
  if (issue.reason === 'invalid_option') return 'Selecciona una opción válida.'
  const limits = requestLimits[issue.field]
  return issue.reason === 'too_short'
    ? 'Escribe al menos ' + limits.min + ' caracteres.'
    : 'Usa hasta ' + limits.max + ' caracteres.'
}

const shortDateFormat = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })
const fullDateFormat = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' })

export function formatDate(value: string, withTime = false) {
  return (withTime ? fullDateFormat : shortDateFormat).format(new Date(value))
}
