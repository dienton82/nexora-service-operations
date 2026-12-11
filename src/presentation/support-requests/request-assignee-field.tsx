import { requestLimits } from '../../domain/support-requests/support-request'
import { Select } from '../shared/select'
import type { SelectOption } from '../shared/select'
import { FormField } from './request-form'

const customChoice = 0
const suggestions = [
  { value: '', label: 'Sin asignar' },
  { value: 'Equipo de plataformas', label: 'Equipo de plataformas' },
  { value: 'Mesa de ayuda', label: 'Mesa de ayuda' },
  { value: 'Equipo de redes', label: 'Equipo de redes' },
  { value: 'Equipo de seguridad', label: 'Equipo de seguridad' },
]

interface AssigneeFieldProps {
  value: string
  savedAssignee: string | undefined
  custom: boolean
  error: string | undefined
  onChange: (value: string) => void
  onCustomChange: (custom: boolean) => void
  onBlur: () => void
  fieldRef: (element: HTMLButtonElement | HTMLInputElement | null) => void
}

export function RequestAssigneeField({
  value, savedAssignee, custom, error, onChange, onCustomChange, onBlur, fieldRef,
}: AssigneeFieldProps) {
  const existing = custom ? savedAssignee : value
  const options: SelectOption<string | number>[] = [...suggestions]
  if (existing && !suggestions.some((option) => option.value === existing)) {
    options.push({ value: existing, label: existing })
  }
  options.push({ value: customChoice, label: 'Escribir otro responsable' })

  function selectAssignee(choice: string | number) {
    if (typeof choice === 'number') {
      onCustomChange(true)
    } else {
      onCustomChange(false)
      onChange(choice)
    }
  }

  return (
    <>
      <FormField id="assigned-to" label="Responsable" error={custom ? undefined : error}>
        <Select id="assigned-to" value={custom ? customChoice : value} options={options}
          onValueChange={selectAssignee} onBlur={onBlur} ref={custom ? undefined : fieldRef}
          aria-invalid={!custom && Boolean(error)}
          aria-describedby={!custom && error ? 'assigned-to-error' : undefined} />
      </FormField>
      {custom && (
        <FormField id="custom-assigned-to" label="Otro responsable" error={error} hint="Usa un nombre ficticio.">
          <input id="custom-assigned-to" value={value} maxLength={requestLimits.assignedTo.max}
            onChange={(event) => onChange(event.target.value)} onBlur={onBlur} ref={fieldRef}
            aria-invalid={Boolean(error)} aria-describedby={error ? 'custom-assigned-to-error' : 'custom-assigned-to-hint'} />
        </FormField>
      )}
    </>
  )
}
