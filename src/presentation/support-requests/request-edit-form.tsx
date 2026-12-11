import { Save } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { prepareUpdate } from '../../domain/support-requests/support-request'
import type { SupportRequest, UpdateRequest } from '../../domain/support-requests/support-request'
import { Dialog } from '../shared/dialog'
import { Feedback } from '../shared/feedback'
import { Select } from '../shared/select'
import { RequestAssigneeField } from './request-assignee-field'
import { errorMessage, priorityLabels, statusLabels } from './request-copy'
import { FormField, setValidationErrors, useSubmissionLock } from './request-form'
import { priorityOptions, statusOptions } from './request-options'
import { useUpdateRequest } from './request-queries'

type EditInput = Omit<UpdateRequest, 'assignedTo'> & { assignedTo: string }

function toForm(request: SupportRequest): EditInput {
  return { status: request.status, priority: request.priority, assignedTo: request.assignedTo ?? '' }
}

export function RequestEditForm({ request }: { request: SupportRequest }) {
  const mutation = useUpdateRequest(request.id)
  const [draft, setDraft] = useState<UpdateRequest | null>(null)
  const [saved, setSaved] = useState(false)
  const [customAssignee, setCustomAssignee] = useState(false)
  const savedMessage = useRef<HTMLDivElement>(null)
  const submitOnce = useSubmissionLock()
  const { control, handleSubmit, reset, setError, formState: { errors, isDirty } } = useForm<EditInput>({
    defaultValues: toForm(request),
  })

  useEffect(() => {
    if (saved && !draft) savedMessage.current?.focus()
  }, [saved, draft])

  function review(input: EditInput) {
    setSaved(false)
    try {
      setDraft(prepareUpdate(input))
    } catch (error) {
      if (!setValidationErrors(error, setError)) throw error
    }
  }

  async function confirm() {
    if (!draft) return
    await submitOnce(async () => {
      try {
        const updated = await mutation.mutateAsync(draft)
        reset(toForm(updated))
        setCustomAssignee(false)
        setSaved(true)
      } catch (error) {
        setError('root', { message: errorMessage(error) })
      } finally {
        setDraft(null)
      }
    })
  }

  return (
    <section className="panel form-panel edit-panel" aria-labelledby="edit-request-heading">
      <h2 id="edit-request-heading">Gestionar solicitud</h2>
      <form onSubmit={handleSubmit(review)} noValidate>
        <div className="form-grid">
          <FormField id="edit-status" label="Estado" error={errors.status?.message}>
            <Controller name="status" control={control} render={({ field }) => (
              <Select id="edit-status" value={field.value} onValueChange={field.onChange} onBlur={field.onBlur}
                ref={field.ref} options={statusOptions} aria-invalid={Boolean(errors.status)}
                aria-describedby={errors.status ? 'edit-status-error' : undefined} />
            )} />
          </FormField>
          <FormField id="edit-priority" label="Prioridad" error={errors.priority?.message}>
            <Controller name="priority" control={control} render={({ field }) => (
              <Select id="edit-priority" value={field.value} onValueChange={field.onChange} onBlur={field.onBlur}
                ref={field.ref} options={priorityOptions} aria-invalid={Boolean(errors.priority)}
                aria-describedby={errors.priority ? 'edit-priority-error' : undefined} />
            )} />
          </FormField>
          <Controller name="assignedTo" control={control} render={({ field }) => (
            <RequestAssigneeField value={field.value} savedAssignee={request.assignedTo} custom={customAssignee}
              error={errors.assignedTo?.message} onChange={field.onChange} onBlur={field.onBlur}
              fieldRef={field.ref} onCustomChange={setCustomAssignee} />
          )} />
        </div>
        {errors.root?.message && <Feedback type="error">{errors.root.message}</Feedback>}
        {saved && (
          <div ref={savedMessage} tabIndex={-1} id="edit-result">
            <Feedback type="success">Los cambios se guardaron.</Feedback>
          </div>
        )}
        <div className="form-actions">
          <button type="button" className="button button--secondary" disabled={!isDirty}
            onClick={() => { reset(toForm(request)); setCustomAssignee(false); setSaved(false) }}>Descartar</button>
          <button type="submit" className="button button--primary" disabled={!isDirty || mutation.isPending}>
            <Save size={16} aria-hidden="true" /> Guardar cambios
          </button>
        </div>
      </form>
      {draft && (
        <Dialog title="Confirmar cambios" busy={mutation.isPending} onClose={() => setDraft(null)}>
          <p className="dialog-description">Se actualizará la solicitud {request.id}.</p>
          <dl className="confirmation-list">
            <div><dt>Estado</dt><dd>{statusLabels[draft.status]}</dd></div>
            <div><dt>Prioridad</dt><dd>{priorityLabels[draft.priority]}</dd></div>
            <div><dt>Responsable</dt><dd>{draft.assignedTo ?? 'Sin asignar'}</dd></div>
          </dl>
          <div className="dialog-actions">
            <button type="button" className="button button--secondary" disabled={mutation.isPending}
              onClick={() => setDraft(null)}>Volver</button>
            <button type="button" className="button button--primary" disabled={mutation.isPending}
              onClick={() => void confirm()}>{mutation.isPending ? 'Guardando…' : 'Confirmar cambios'}</button>
          </div>
        </Dialog>
      )}
    </section>
  )
}
