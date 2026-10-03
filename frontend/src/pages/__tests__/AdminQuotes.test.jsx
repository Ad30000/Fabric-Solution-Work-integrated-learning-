import { describe, expect, test, vi, beforeEach } from 'vitest'
import { render, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import AdminQuotes from '../AdminQuotes'
import { api } from '../../api/client'

vi.mock('../../api/client', () => ({
  api: {
    adminQuotes: vi.fn(),
    priceQuote: vi.fn(),
    markQuoteSent: vi.fn(),
    convertQuote: vi.fn(),
  },
}))

const items = [
  { quote_item_id: 1, product_id: 1, quantity: 2, Product: { name: 'Premium Velvet Fabric', price: '300.00' } },
]

const OLDER = {
  quote_id: 201, name: 'Older Customer', contact: '0821111111', phone: '0821111111', email: null,
  status: 'New', admin_price: null, created_at: '2026-10-01T08:00:00.000Z', QuoteItems: items,
}
const NEWER = {
  quote_id: 202, name: 'Newer Customer', contact: '0832222222', phone: '0832222222', email: 'newer@example.com',
  status: 'Priced', admin_price: '550.00', created_at: '2026-10-03T08:00:00.000Z', QuoteItems: items,
}

const renderPage = () =>
  render(
    <MemoryRouter>
      <AdminQuotes />
    </MemoryRouter>
  )

describe('Sprint 3 admin quote dashboard', () => {
  beforeEach(() => {
    Object.values(api).forEach((fn) => fn.mockReset())
    vi.mocked(api.adminQuotes).mockResolvedValue({ quotes: [OLDER, NEWER] })
  })

  test('lists incoming quotes newest first', async () => {
    renderPage()
    const cards = await screen.findAllByTestId('quote-card')
    expect(within(cards[0]).getByText('Quote #202')).toBeInTheDocument()
    expect(within(cards[1]).getByText('Quote #201')).toBeInTheDocument()
  })

  test('assigns a price to a quote', async () => {
    const user = userEvent.setup()
    vi.mocked(api.priceQuote).mockResolvedValue({ quote: { ...OLDER, admin_price: '480.00', status: 'Priced' } })
    renderPage()

    const card = (await screen.findAllByTestId('quote-card'))[1]
    await user.click(within(card).getByRole('button', { name: /set quote price/i }))

    const input = screen.getByLabelText('Quote Price (R)')
    expect(input).toHaveValue(600) // pre-filled with catalogue total
    await user.clear(input)
    await user.type(input, '480')
    await user.click(screen.getByRole('button', { name: /save price/i }))

    expect(api.priceQuote).toHaveBeenCalledWith(201, 480)
    expect(await screen.findByText(/price saved for quote #201/i)).toBeInTheDocument()
  })

  test('sends a priced quote via WhatsApp and email, marking it as sent', async () => {
    const user = userEvent.setup()
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(null)
    vi.mocked(api.markQuoteSent).mockResolvedValue({})
    renderPage()

    const card = (await screen.findAllByTestId('quote-card'))[0]
    await user.click(within(card).getByRole('button', { name: /whatsapp/i }))

    const waUrl = new URL(openSpy.mock.calls[0][0])
    expect(waUrl.origin + waUrl.pathname).toBe('https://wa.me/27832222222')
    expect(waUrl.searchParams.get('text')).toContain('Quoted Price: R550.00')
    expect(api.markQuoteSent).toHaveBeenCalledWith(202)

    await user.click(within(card).getByRole('button', { name: /email/i }))
    const mailUrl = openSpy.mock.calls[1][0]
    expect(mailUrl).toMatch(/^mailto:newer@example\.com\?subject=/)
    expect(decodeURIComponent(mailUrl)).toContain('Quoted Price: R550.00')
  })

  test('converting a quote calls the live-order API and confirms the new order', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.mocked(api.convertQuote).mockResolvedValue({ order: { order_id: 9001 } })
    renderPage()

    const card = (await screen.findAllByTestId('quote-card'))[0]
    await user.click(within(card).getByRole('button', { name: /convert to order/i }))

    expect(api.convertQuote).toHaveBeenCalledWith(202)
    expect(await screen.findByText(/converted to order ORD-09001/i)).toBeInTheDocument()
    await waitFor(() => expect(api.adminQuotes).toHaveBeenCalledTimes(2)) // list refreshed
  })
})
