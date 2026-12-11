import { CheckCircle2, CircleAlert, LoaderCircle } from 'lucide-react'
import type { ReactNode } from 'react'

export function Feedback({ type, children }: { type: 'success' | 'error'; children: ReactNode }) {
  const Icon = type === 'error' ? CircleAlert : CheckCircle2
  return (
    <div className={'feedback feedback--' + type} role={type === 'error' ? 'alert' : 'status'}>
      <Icon size={19} aria-hidden="true" />
      <div>{children}</div>
    </div>
  )
}

export function Loading({ children }: { children: string }) {
  return (
    <div className="loading-state" role="status">
      <LoaderCircle className="spinner" size={21} aria-hidden="true" />
      <span>{children}</span>
    </div>
  )
}
