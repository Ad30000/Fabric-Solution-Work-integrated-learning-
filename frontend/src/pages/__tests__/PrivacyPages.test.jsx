import { describe, expect, test, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import PrivacyRequest from '../PrivacyRequest'
import Sitemap from '../Sitemap'
import { api } from '../../api/client'

vi.mock('../../api/client', () => ({ api: { createPrivacyRequest: vi.fn() } }))

const renderPage = (Page) =>
  render(
    <MemoryRouter>
      <Page />
    </MemoryRouter>
  )

async function fill(user, { type = /copy of my personal information/i, details = '' } = {}) {
  await user.click(screen.getByLabelText(type))
  await user.type(screen.getByLabelText('Full name'), 'Thandi Customer')
  await user.type(screen.getByLabelText(/email address you used/i), 'thandi@example.com')
  if (details) await user.type(screen.getByLabelText(/details/i), details)
}

describe('POPIA privacy request form', () => {
  beforeEach(() => vi.mocked(api.createPrivacyRequest).mockReset())

  test('offers the four POPIA rights', () => {
    renderPage(PrivacyRequest)
    expect(screen.getByRole('heading', { level: 1, name: 'Your privacy rights' })).toBeInTheDocument()
    expect(screen.getAllByRole('radio')).toHaveLength(4)
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/privacy')
    expect(document.title).toMatch(/^Privacy Request \|/)
  })

  test('the send button stays disabled until name and email are filled in', async () => {
    const user = userEvent.setup()
    renderPage(PrivacyRequest)
    const send = screen.getByRole('button', { name: 'Send request' })
    expect(send).toBeDisabled()
    await fill(user)
    expect(send).toBeEnabled()
  })

  test('sends the request and shows the reference number', async () => {
    const user = userEvent.setup()
    vi.mocked(api.createPrivacyRequest).mockResolvedValue({ reference: 'PR-00004' })
    renderPage(PrivacyRequest)

    await fill(user, { type: /delete my personal information/i, details: 'Quote #12' })
    await user.click(screen.getByRole('button', { name: 'Send request' }))

    expect(api.createPrivacyRequest).toHaveBeenCalledWith({
      request_type: 'deletion',
      name: 'Thandi Customer',
      email: 'thandi@example.com',
      details: 'Quote #12',
    })
    expect(await screen.findByText('PR-00004')).toBeInTheDocument()
    expect(screen.getByText(/within 30 days/i)).toBeInTheDocument()
  })

  test('a correction needs details before it is sent', async () => {
    const user = userEvent.setup()
    renderPage(PrivacyRequest)
    await fill(user, { type: /correct my personal information/i })
    await user.click(screen.getByRole('button', { name: 'Send request' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/what needs to be corrected/i)
    expect(api.createPrivacyRequest).not.toHaveBeenCalled()
  })
})

describe('HTML sitemap', () => {
  test('links every public page and the XML sitemap, but no private pages', () => {
    renderPage(Sitemap)
    expect(screen.getByRole('heading', { level: 1, name: 'Sitemap' })).toBeInTheDocument()
    for (const [name, href] of [
      ['Home', '/'],
      ['All products', '/products'],
      ['Request a quote', '/quote'],
      ['Track your order', '/track-order'],
      ['Privacy request (POPIA)', '/privacy/request'],
      ['Terms of Service', '/terms'],
      ['Privacy Policy', '/privacy'],
    ]) {
      expect(screen.getByRole('link', { name })).toHaveAttribute('href', href)
    }
    expect(screen.getByRole('link', { name: 'XML sitemap' })).toHaveAttribute('href', '/sitemap.xml')
    const links = screen.getAllByRole('link').map((link) => link.getAttribute('href'))
    expect(links.some((href) => href.startsWith('/admin') || href === '/checkout')).toBe(false)
    expect(within(screen.getByRole('navigation', { name: 'Legal' })).getAllByRole('link')).toHaveLength(2)
  })
})

// References
//
// Title: Introduction | Testing Library (user-event)
// Author: Testing Library
// Date: (N/A)
// Version: @testing-library/user-event 14.6.7
// Availability: https://testing-library.com/docs/user-event/intro
