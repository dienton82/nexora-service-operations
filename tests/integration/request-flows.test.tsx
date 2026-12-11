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
import type { DemoStore } from '../../src/infrastructure/mocks/demo-store'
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

function renderApp(path: string, demo: DemoStore = store) {
  const repository = createRestSupportRequestRepository(origin)
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <RequestProvider services={{ requests: createSupportRequestUseCases(repository), demo: demo.controls }}>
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
    fireEvent.click(screen.getByRole('button', { name: 'Restablecer filtros' }))
    expect(document.activeElement).toBe(screen.getByRole('searchbox', { name: 'Buscar' }))
    await screen.findByText('1–6 de 24 solicitudes')
  })

  it('pagina, busca por cliente y muestra el estado vacío sin perder las métricas', async () => {
    renderApp('/solicitudes')
    await screen.findByText('1–6 de 24 solicitudes')
    fireEvent.click(screen.getByRole('button', { name: 'Página siguiente' }))
    await screen.findByText('7–12 de 24 solicitudes')
    const search = screen.getByRole('searchbox', { name: 'Buscar' })
    fireEvent.change(search, { target: { value: 'mercado aureo' } })
    const matches = store.list().filter(({ customer }) => customer === 'Mercado Áureo')
    await screen.findByText('1–' + matches.length + ' de ' + matches.length + ' solicitudes')
    expect(screen.getAllByRole('row')).toHaveLength(matches.length + 1)
    fireEvent.change(search, { target: { value: 'sin coincidencia en la demostración' } })
    await screen.findByText('Sin solicitudes para mostrar')
    expect(screen.getByRole('region', { name: 'Indicadores de solicitudes' }).textContent).toContain('24')
  })

  it('cancela un listado obsoleto cuando se aplica una búsqueda nueva', async () => {
    store.controls.setLatency(900)
    const fetch = vi.spyOn(globalThis, 'fetch')
    renderApp('/solicitudes')
    await screen.findByText('Cargando solicitudes…')
    await waitFor(() => expect(fetch).toHaveBeenCalled())
    const signal = fetch.mock.calls[0]?.[1]?.signal
    expect(signal?.aborted).toBe(false)
    store.controls.setLatency(0)
    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar' }), { target: { value: 'inventario' } })
    await screen.findByRole('link', { name: 'Sincronización detenida en terminales de inventario' })
    expect(signal?.aborted).toBe(true)
    expect(screen.queryByRole('link', { name: 'Acceso intermitente al portal de operaciones' })).toBeNull()
  })

  it('permite recuperar el listado después de un error de servidor', async () => {
    store.controls.setNextError('list', 500)
    renderApp('/solicitudes')
    expect((await screen.findByRole('alert')).textContent).toContain('no pudo completar')
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    await screen.findByText('1–6 de 24 solicitudes')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('rechaza escrituras REST inválidas sin modificar el mock', async () => {
    const before = store.list().find(({ id }) => id === 'NX-1048')
    const invalidPatch = await fetch(origin + '/support-requests/NX-1048', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'archived' }),
    })
    const malformedCreate = await fetch(origin + '/support-requests', { method: 'POST', body: '{' })
    expect(invalidPatch.status).toBe(400)
    expect(malformedCreate.status).toBe(400)
    expect(store.list()).toHaveLength(24)
    expect(store.list().find(({ id }) => id === 'NX-1048')).toEqual(before)
  })

  it('recupera las solicitudes persistidas y actualiza el listado al restablecer la demo', async () => {
    const persistent = createDemoStore()
    persistent.replace(persistent.list().slice(1))
    const restored = createDemoStore()
    restored.controls.setLatency(0)
    server.use(...createMockHandlers(restored, origin))
    renderApp('/solicitudes', restored)
    await screen.findByText('1–6 de 23 solicitudes')
    fireEvent.click(screen.getByRole('button', { name: 'Simulación de API' }))
    fireEvent.click(screen.getByRole('button', { name: 'Restablecer datos de demo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar restablecimiento' }))
    await screen.findByText('Se restablecieron los datos de demostración.')
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar diálogo' }))
    await screen.findByText('1–6 de 24 solicitudes')
    expect(createDemoStore().list()).toHaveLength(24)
  })

  it('asocia el error al campo inválido y enfoca el primer error sin persistir una solicitud', async () => {
    const write = vi.spyOn(store, 'replace')
    renderApp('/solicitudes/nueva')
    const title = await screen.findByLabelText('Título')
    fireEvent.click(screen.getByRole('button', { name: 'Crear solicitud' }))
    await waitFor(() => expect(title.getAttribute('aria-invalid')).toBe('true'))
    expect(title.getAttribute('aria-describedby')).toBe('title-error')
    expect(document.activeElement).toBe(title)
    expect(write).not.toHaveBeenCalled()
  })

  it('previene el doble envío y abre el detalle tras crear', async () => {
    store.controls.setLatency(70)
    const write = vi.spyOn(store, 'replace')
    renderApp('/solicitudes/nueva')
    fireEvent.change(await screen.findByLabelText('Título'), { target: { value: 'Incidencia de prueba' } })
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
    fireEvent.change(await screen.findByLabelText('Título'), { target: { value: 'Fallo de conexión' } })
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
    const saved = await screen.findByText('Los cambios se guardaron.')
    expect(document.activeElement).toBe(saved.closest('#edit-result'))
    expect(store.list().find((request) => request.id === 'NX-1048')).toMatchObject({
      status: 'resolved', priority: 'low', assignedTo: 'Equipo orbital ficticio',
    })
  })

  it('ajusta la latencia y programa un error desde los selectores del diálogo', async () => {
    renderApp('/solicitudes/NX-1048')
    await screen.findByRole('heading', { name: 'Acceso intermitente al portal de operaciones' })
    const opener = screen.getByRole('button', { name: 'Simulación de API' })
    opener.focus()
    fireEvent.click(opener)
    await chooseOption('Latencia', '350 ms')
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(store.controls.getLatency()).toBe(350)
    await chooseOption('Próxima operación', 'Consultar detalle')
    await chooseOption('Error HTTP', '404')
    fireEvent.click(screen.getByRole('button', { name: 'Simular' }))
    expect(store.takeError('get')).toBe(404)
    const close = screen.getByRole('button', { name: 'Cerrar diálogo' })
    close.focus()
    fireEvent.click(close)
    expect(document.activeElement).toBe(opener)
  })

  it('muestra el error 404 al consultar una solicitud inexistente', async () => {
    renderApp('/solicitudes/NX-0')
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('ya no está disponible'))
  })
})
