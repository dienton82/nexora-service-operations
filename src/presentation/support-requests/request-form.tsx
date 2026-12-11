import { useRef } from 'react'
import type { ReactNode } from 'react'
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { RequestValidationError } from '../../domain/support-requests/support-request'
import { validationMessage } from './request-copy'

export function FormField({ id, label, error, hint, children }: {
  id: string
  label: string
  error?: string | undefined
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? <p className="field-error" id={id + '-error'}>{error}</p>
        : hint && <p className="field-hint" id={id + '-hint'}>{hint}</p>}
    </div>
  )
}

export function setValidationErrors<T extends FieldValues>(error: unknown, setError: UseFormSetError<T>) {
  if (!(error instanceof RequestValidationError)) return false
  error.issues.forEach((issue, index) => {
    setError(issue.field as Path<T>, { message: validationMessage(issue) }, { shouldFocus: index === 0 })
  })
  return true
}

export function useSubmissionLock() {
  const active = useRef(false)

  return async (submit: () => Promise<void>) => {
    if (active.current) return
    active.current = true
    try {
      await submit()
    } finally {
      active.current = false
    }
  }
}
