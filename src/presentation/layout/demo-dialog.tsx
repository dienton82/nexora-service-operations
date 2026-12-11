import { useIsMutating, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { demoOperations, demoStatuses } from '../../application/support-requests/ports/demo-controls'
import type { DemoControls, DemoOperation, DemoStatus } from '../../application/support-requests/ports/demo-controls'
import { Dialog } from '../shared/dialog'
import { Feedback } from '../shared/feedback'
import { Select } from '../shared/select'
import { FormField } from '../support-requests/request-form'

const operations: Record<DemoOperation, string> = {
  list: 'Consultar listado',
  get: 'Consultar detalle',
  create: 'Crear solicitud',
  update: 'Actualizar solicitud',
}

const latencyOptions = [
  { value: 0, label: 'Sin demora' },
  { value: 350, label: '350 ms' },
  { value: 1200, label: '1,2 segundos' },
  { value: 2600, label: '2,6 segundos' },
]
const operationOptions = demoOperations.map((value) => ({ value, label: operations[value] }))
const statusOptions = demoStatuses.map((value) => ({ value, label: String(value) }))

export function DemoDialog({ demo, onClose }: { demo: DemoControls; onClose: () => void }) {
  const queryClient = useQueryClient()
  const isMutating = useIsMutating() > 0
  const [latency, setLatency] = useState(() => demo.getLatency())
  const [operation, setOperation] = useState<DemoOperation>('list')
  const [status, setStatus] = useState<DemoStatus>(500)
  const [confirming, setConfirming] = useState(false)
  const [notice, setNotice] = useState('')

  async function reset() {
    await queryClient.cancelQueries()
    demo.reset()
    setConfirming(false)
    setLatency(demo.getLatency())
    setNotice('Se restablecieron los datos de demostración.')
    void queryClient.resetQueries()
  }

  return (
    <Dialog title="Simulación de API" onClose={onClose}>
      <div className="form-grid">
        <div className="demo-control">
          <FormField id="demo-latency" label="Latencia">
            <Select id="demo-latency" value={latency} options={latencyOptions} onValueChange={setLatency} />
          </FormField>
          <button type="button" className="button button--secondary" onClick={() => {
            demo.setLatency(latency)
            setNotice('Latencia aplicada a las próximas solicitudes.')
          }}>Aplicar</button>
        </div>
        <div className="demo-control demo-control--failure">
          <FormField id="demo-operation" label="Próxima operación">
            <Select id="demo-operation" value={operation} options={operationOptions} onValueChange={setOperation} />
          </FormField>
          <FormField id="demo-error" label="Error HTTP">
            <Select id="demo-error" value={status} options={statusOptions} onValueChange={setStatus} />
          </FormField>
          <button type="button" className="button button--secondary" onClick={() => {
            demo.setNextError(operation, status)
            setNotice('La siguiente operación seleccionada devolverá el error ' + status + '.')
          }}>Simular</button>
        </div>
        {notice && <Feedback type="success">{notice}</Feedback>}
        <div className="demo-reset">
          {confirming && <p>Se reemplazarán las solicitudes guardadas por los datos iniciales.</p>}
          <div className="flex flex-wrap gap-2">
            {confirming ? (
              <>
                <button type="button" className="button button--secondary" onClick={() => setConfirming(false)}>Cancelar</button>
                <button type="button" className="button button--primary" disabled={isMutating}
                  onClick={() => void reset()}>Confirmar restablecimiento</button>
              </>
            ) : (
              <button type="button" className="button button--secondary" disabled={isMutating}
                onClick={() => setConfirming(true)}>Restablecer datos de demo</button>
            )}
          </div>
        </div>
      </div>
    </Dialog>
  )
}
