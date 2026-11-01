// The privacy request form against the real API client, with fetch stubbed,
// so server responses (success and errors) are handled end to end.
import { afterEach, describe, expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import PrivacyRequest from '../PrivacyRequest'

function stubFetch(status, body) {
  const fetchMock = vi.fn(async () => ({ ok: status < 400, status, json: async () => body }))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

async function submitForm() {
  const user = userEvent.setup()
  render(
    <MemoryRouter>
      <PrivacyRequest />
    </MemoryRouter>
  )
  await user.type(screen.getByLabelText('Full name'), 'Thandi Customer')
  await user.type(screen.getByLabelText(/email address you used/i), 'thandi@example.com')
  await user.click(screen.getByRole('button', { name: 'Send request' }))
}

describe('privacy request form with the API client', () => {
  afterEach(() => vi.unstubAllGlobals())

  test('posts JSON to /api/privacy/requests and shows the reference', async () => {
    const fetchMock = stubFetch(201, { reference: 'PR-00010' })
    await submitForm()

    expect(await screen.findByText('PR-00010')).toBeInTheDocument()
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/privacy/requests')
    expect(options.method).toBe('POST')
    expect(JSON.parse(options.body)).toEqual({
      request_type: 'access',
      name: 'Thandi Customer',
      email: 'thandi@example.com',
      details: '',
    })
  })

  test('shows the message the server sends back, e.g. the rate limit', async () => {
    stubFetch(429, { message: 'Too many requests. Please try again later or email us.' })
    await submitForm()

    expect(await screen.findByRole('alert')).toHaveTextContent(/Too many requests/)
    expect(screen.getByRole('button', { name: 'Send request' })).toBeEnabled()
  })
})
