import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRestSupportRequestRepository } from '../../src/infrastructure/http/rest-support-request-repository'

const repository = createRestSupportRequestRepository('https://demo.invalid')
afterEach(() => vi.unstubAllGlobals())

describe('adaptador REST', () => {
  it('rechaza respuestas con un estado ajeno al dominio', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({
      id: 'NX-1', title: 'Incidencia', description: 'El portal no responde', customer: 'Nodo Ficticio',
      status: 'archived', priority: 'low', createdAt: '2026-12-01T13:00:00Z', updatedAt: '2026-12-01T13:00:00Z',
    })))
    await expect(repository.get('NX-1')).rejects.toMatchObject({ code: 'invalid_response' })
  })

  it('clasifica una respuesta positiva con cuerpo no JSON como inválida', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html></html>')))
    await expect(repository.get('NX-1')).rejects.toMatchObject({ code: 'invalid_response' })
  })

  it('devuelve una solicitud sin responsable opcional y codifica el identificador de la ruta', async () => {
    const fields = {
      id: 'NX/1', title: 'Incidencia', description: 'El portal no responde', customer: 'Nodo Ficticio',
      status: 'open', priority: 'low', createdAt: '2026-12-01T13:00:00Z', updatedAt: '2026-12-01T13:00:00Z',
    }
    const fetch = vi.fn().mockResolvedValue(Response.json({ ...fields, unknownField: 'ignorado' }))
    vi.stubGlobal('fetch', fetch)
    await expect(repository.get(fields.id)).resolves.toEqual(fields)
    expect(fetch).toHaveBeenCalledWith('https://demo.invalid/support-requests/NX%2F1', { signal: null })
  })

  it.each([[400, 'validation'], [404, 'not_found'], [500, 'server']])(
    'clasifica la respuesta HTTP %s y conserva las cancelaciones',
    async (status, code) => {
      const fetch = vi.fn().mockResolvedValue(new Response(null, { status }))
      vi.stubGlobal('fetch', fetch)
      await expect(repository.get('NX-1')).rejects.toMatchObject({ code })

      const controller = new AbortController()
      controller.abort()
      fetch.mockRejectedValueOnce(controller.signal.reason)
      await expect(repository.get('NX-1', controller.signal)).rejects.toMatchObject({ name: 'AbortError' })
      expect(fetch).toHaveBeenLastCalledWith('https://demo.invalid/support-requests/NX-1', { signal: controller.signal })
    },
  )
})
