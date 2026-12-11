// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { MemoryRouter } from 'react-router'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSupportRequestUseCases } from '../../src/application/support-requests/use-cases/support-request-use-cases'
import { createRestSupportRequestRepository } from '../../src/infrastructure/http/rest-support-request-repository'
import { createDemoStore } from '../../src/infrastructure/mocks/demo-store'
import { createMockHandlers } from '../../src/infrastructure/mocks/handlers'
import { App } from '../../src/presentation/app'
import { RequestProvider } from '../../src/presentation/support-requests/request-context'

const origin = 'http://localhost'
const store = createDemoStore(false)
const server = setupServer(...createMockHandlers(store, origin))

beforeAll(() => {
  HTMLElement.prototype.scrollIntoView ??= () => {}
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function () { this.open = true }
    HTMLDialogElement.prototype.close = function () { this.open = false }
  }
  server.listen({ onUnhandledRequest: 'error' })
})
beforeEach(() => {
  store.controls.reset()
  store.controls.setLatency(0)
  window.localStorage.clear()
})
afterEach(() => {
  cleanup()
  server.resetHandlers()
  vi.restoreAllMocks()
})
afterAll(() => server.close())

function renderApp(path: string) {
  const repository = createRestSupportRequestRepository(origin)
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <RequestProvider services={{ requests: createSupportRequestUseCases(repository), demo: store.controls }}>
        <MemoryRouter initialEntries={[path]}><App /></MemoryRouter>
      </RequestProvider>
    </QueryClientProvider>,
  )
}

async function chooseOption(label: string, option: string) {
  fireEvent.keyDown(screen.getByRole('combobox', { name: label }), { key: 'Enter' })
  fireEvent.keyDown(await screen.findByRole('option', { name: option }), { key: 'Enter' })
  await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull())
}

describe('flujos de solicitudes', () => {
  it('lista, combina filtros y restaura su selección al volver a montar', async () => {
    const view = renderApp('/solicitudes')
    await screen.findByText('1–6 de 24 solicitudes')
    await chooseOption('Estado', 'Abierta')
    await chooseOption('Prioridad', 'Crítica')
    await chooseOption('Ordenar por', 'Mayor prioridad')
    await screen.findByText('1 de 1 solicitud')
    expect(screen.queryByText('Sincronización detenida en terminales de inventario')).toBeNull()
    view.unmount()
    renderApp('/solicitudes')
    await screen.findByText('1 de 1 solicitud')
    expect(screen.getByRole('combobox', { name: 'Prioridad' }).textContent).toContain('Crítica')
    expect(screen.getByRole('combobox', { name: 'Ordenar por' }).textContent).toContain('Mayor prioridad')
  })

  it('previene el doble envío y abre el detalle tras crear', async () => {
    store.controls.setLatency(70)
    const write = vi.spyOn(store, 'replace')
    renderApp('/solicitudes/nueva')
    fireEvent.change(screen.getByLabelText('Título'), { target: { value: 'Incidencia de prueba' } })
    fireEvent.change(screen.getByLabelText('Cliente'), { target: { value: 'Estudio Ficticio' } })
    fireEvent.change(screen.getByLabelText('Descripción'), { target: { value: 'La terminal de prueba no responde.' } })
    await chooseOption('Prioridad', 'Alta')
    const form = screen.getByRole('button', { name: 'Crear solicitud' }).closest('form')
    if (!form) throw new Error('El formulario de creación debe existir')
    fireEvent.submit(form)
    fireEvent.submit(form)
    await screen.findByText('La solicitud se creó correctamente.')
    expect(write).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('heading', { name: 'Incidencia de prueba' })).toBeTruthy()
    expect(store.list().find(({ title }) => title === 'Incidencia de prueba')?.priority).toBe('high')
  })

  it.each([
    ['HTTP 400', 'rechazó los datos', () => store.controls.setNextError('create', 400)],
    ['un fallo de red', 'Se interrumpió la conexión', () => {
      server.use(http.post(origin + '/support-requests', () => HttpResponse.error()))
    }],
  ] as const)('conserva el borrador de creación ante %s', async (_scenario, message, fail) => {
    fail()
    renderApp('/solicitudes/nueva')
    fireEvent.change(screen.getByLabelText('Título'), { target: { value: 'Fallo de conexión' } })
    fireEvent.change(screen.getByLabelText('Cliente'), { target: { value: 'Operación Ficticia' } })
    fireEvent.change(screen.getByLabelText('Descripción'), { target: { value: 'La red de ensayo dejó de responder.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Crear solicitud' }))
    expect((await screen.findByRole('alert')).textContent).toContain(message)
    expect(screen.getByLabelText<HTMLInputElement>('Título').value).toBe('Fallo de conexión')
  })

  it('conserva cambios ante HTTP 500 y actualiza tras confirmarlos de nuevo', async () => {
    store.controls.setNextError('update', 500)
    renderApp('/solicitudes/NX-1048')
    await screen.findByRole('heading', { name: 'Acceso intermitente al portal de operaciones' })
    await chooseOption('Estado', 'Resuelta')
    await chooseOption('Prioridad', 'Baja')
    await chooseOption('Responsable', 'Escribir otro responsable')
    fireEvent.change(screen.getByLabelText('Otro responsable'), { target: { value: 'Equipo orbital ficticio' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Confirmar cambios' }))
    expect((await screen.findByRole('alert')).textContent).toContain('no pudo completar')
    expect(screen.getByRole('combobox', { name: 'Estado' }).textContent).toContain('Resuelta')
    expect(screen.getByLabelText<HTMLInputElement>('Otro responsable').value).toBe('Equipo orbital ficticio')
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Confirmar cambios' }))
    await screen.findByText('Los cambios se guardaron.')
    expect(store.list().find((request) => request.id === 'NX-1048')).toMatchObject({
      status: 'resolved', priority: 'low', assignedTo: 'Equipo orbital ficticio',
    })
  })

  it('ajusta la latencia y programa un error desde los selectores del diálogo', async () => {
    renderApp('/solicitudes/NX-1048')
    await screen.findByRole('heading', { name: 'Acceso intermitente al portal de operaciones' })
    fireEvent.click(screen.getByRole('button', { name: 'Simulación de API' }))
    await chooseOption('Latencia', '350 ms')
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(store.controls.getLatency()).toBe(350)
    await chooseOption('Próxima operación', 'Consultar detalle')
    await chooseOption('Error HTTP', '404')
    fireEvent.click(screen.getByRole('button', { name: 'Simular' }))
    expect(store.takeError('get')).toBe(404)
  })

  it('muestra el error 404 al consultar una solicitud inexistente', async () => {
    renderApp('/solicitudes/NX-0')
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('ya no está disponible'))
  })
})
