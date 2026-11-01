import { afterEach, describe, expect, test, vi } from 'vitest'
import { api, ApiError } from '../../api/client'

const json = (status, body) => ({ ok: status < 400, status, json: async () => body })

describe('API client', () => {
  afterEach(() => vi.unstubAllGlobals())

  test('sends JSON with credentials to /api', async () => {
    const fetchMock = vi.fn(async () => json(200, { quote: { quote_id: 1 } }))
    vi.stubGlobal('fetch', fetchMock)

    await api.createQuote({ name: 'T' })

    expect(fetchMock).toHaveBeenCalledWith('/api/quotes', expect.objectContaining({
      method: 'POST',
      credentials: 'include',
      body: JSON.stringify({ name: 'T' }),
      headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
    }))
  })

  test('turns an error response into an ApiError with the server message', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json(404, { message: 'Not found here' })))
    const error = await api.trackOrder('ORD-1', 'a@b.co').catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ message: 'Not found here', status: 404 })
  })

  test('falls back to a generic message when the body is not JSON', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 502, json: async () => { throw new Error('html') } })))
    await expect(api.trackOrder('1', 'a@b.co')).rejects.toMatchObject({ message: 'Request failed (502)', status: 502 })
  })

  test('builds the privacy admin URLs', async () => {
    const fetchMock = vi.fn(async () => json(200, {}))
    vi.stubGlobal('fetch', fetchMock)
    await api.privacyRequests('In progress')
    await api.privacyRequests()
    await api.updatePrivacyRequest(3, 'Completed', 'done')
    await api.erasePrivacyData(3)
    const calls = fetchMock.mock.calls.map(([url, o]) => `${o.method || 'GET'} ${url}`)
    expect(calls).toEqual([
      'GET /api/admin/privacy-requests?status=In%20progress',
      'GET /api/admin/privacy-requests',
      'PATCH /api/admin/privacy-requests/3',
      'POST /api/admin/privacy-requests/3/erase',
    ])
  })
})
