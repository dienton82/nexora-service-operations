import { ArrowLeft, Plus } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { requestLimits } from '../../domain/support-requests/support-request'
import type { CreateRequest } from '../../domain/support-requests/support-request'
import { Feedback } from '../shared/feedback'
import { Select } from '../shared/select'
import { errorMessage } from '../support-requests/request-copy'
import { FormField, setValidationErrors, useSubmissionLock } from '../support-requests/request-form'
import { priorityOptions } from '../support-requests/request-options'
import { useCreateRequest } from '../support-requests/request-queries'

export function RequestCreatePage() {
  const navigate = useNavigate()
  const mutation = useCreateRequest()
  const submitOnce = useSubmissionLock()
  const { register, control, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<CreateRequest>({
    defaultValues: { title: '', description: '', customer: '', priority: 'medium' },
  })

  const onSubmit = handleSubmit((input) => submitOnce(async () => {
    try {
      const request = await mutation.mutateAsync(input)
      void navigate('/solicitudes/' + encodeURIComponent(request.id), { state: { created: true }, replace: true })
    } catch (error) {
      if (setValidationErrors(error, setError)) return
      setError('root', { message: errorMessage(error) })
    }
  }))

  return (
    <div className="page-stack form-page">
      <Link className="back-link" to="/solicitudes"><ArrowLeft size={16} aria-hidden="true" /> Volver a solicitudes</Link>
      <div className="page-title">
        <h1>Nueva solicitud</h1>
        <p>Registra una incidencia para iniciar su seguimiento.</p>
      </div>
      <section className="panel form-panel" aria-labelledby="create-heading">
        <h2 id="create-heading">Información de la solicitud</h2>
        <form onSubmit={onSubmit} noValidate>
          <div className="form-grid">
            <FormField id="title" label="Título" error={errors.title?.message}>
              <input id="title" {...register('title')} required maxLength={requestLimits.title.max}
                aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? 'title-error' : undefined}
                placeholder="Ej. Acceso intermitente al portal" />
            </FormField>
            <div className="form-columns">
              <FormField id="customer" label="Cliente" error={errors.customer?.message} hint="Usa un nombre ficticio.">
                <input id="customer" {...register('customer')} required maxLength={requestLimits.customer.max}
                  aria-invalid={Boolean(errors.customer)} aria-describedby={errors.customer ? 'customer-error' : 'customer-hint'}
                  placeholder="Ej. Taller Boreal" />
              </FormField>
              <FormField id="priority" label="Prioridad" error={errors.priority?.message}>
                <Controller name="priority" control={control} render={({ field }) => (
                  <Select id="priority" value={field.value} onValueChange={field.onChange} onBlur={field.onBlur}
                    ref={field.ref} options={priorityOptions} required aria-invalid={Boolean(errors.priority)}
                    aria-describedby={errors.priority ? 'priority-error' : undefined} />
                )} />
              </FormField>
            </div>
            <FormField id="description" label="Descripción" error={errors.description?.message}>
              <textarea id="description" {...register('description')} required rows={5}
                maxLength={requestLimits.description.max} aria-invalid={Boolean(errors.description)}
                aria-describedby={errors.description ? 'description-error' : undefined}
                placeholder="Describe qué ocurre y cuándo se presenta el problema." />
            </FormField>
          </div>
          {errors.root?.message && <Feedback type="error">{errors.root.message}</Feedback>}
          <div className="form-actions">
            <Link to="/solicitudes" className="button button--secondary">Cancelar</Link>
            <button type="submit" className="button button--primary" disabled={isSubmitting || mutation.isPending}>
              <Plus size={17} aria-hidden="true" />{isSubmitting ? 'Creando…' : 'Crear solicitud'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
