import { describe, expect, test, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import QuoteRequest from '../QuoteRequest'
import QuoteSuccess from '../QuoteSuccess'
import { CartProvider } from '../../context/CartContext'
import { api } from '../../api/client'

vi.mock('../../api/client', () => ({
  api: { createQuote: vi.fn() },
}))

const CART = [
  { product_id: 1, name: 'Premium Velvet Fabric', price: '299.99', quantity: 2 },
  { product_id: 8, name: 'Heavy-Duty Staples - 5000 Pack', price: '89.99', quantity: 4 },
]

function renderQuote({ state } = {}) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/quote', state }]}>
      <CartProvider>
        <Routes>
          <Route path="/quote" element={<QuoteRequest />} />
          <Route path="/quote/success" element={<QuoteSuccess />} />
        </Routes>
      </CartProvider>
    </MemoryRouter>
  )
}

async function fillForm(user, { email = 'thandi@example.com' } = {}) {
  await user.type(screen.getByLabelText(/full name/i), 'Thandi Customer')
  if (email) await user.type(screen.getByLabelText(/email address/i), email)
  await user.type(screen.getByLabelText(/phone number/i), '0821234567')
  await user.type(screen.getByLabelText(/additional message/i), 'Bulk order for a workshop')
  await user.click(screen.getByLabelText(/I agree to the/i)) // POPIA consent
}

describe('Sprint 3 quote request form', () => {
  beforeEach(() => {
    vi.mocked(api.createQuote).mockReset()
    localStorage.setItem('kzn_cart', JSON.stringify(CART))
  })

  test('captures cart products, customer details and message, then shows the quote id', async () => {
    const user = userEvent.setup()
    vi.mocked(api.createQuote).mockResolvedValue({ quote: { quote_id: 55 } })
    renderQuote()

    expect(screen.getByText('Premium Velvet Fabric')).toBeInTheDocument()
    await fillForm(user)
    await user.click(screen.getByRole('button', { name: /submit quote request/i }))

    expect(api.createQuote).toHaveBeenCalledWith({
      name: 'Thandi Customer',
      contact: '0821234567',
      email: 'thandi@example.com',
      phone: '0821234567',
      message: 'Bulk order for a workshop',
      submission_channel: 'Website',
      popia_consent: true,
      items: [
        { product_id: 1, quantity: 2 },
        { product_id: 8, quantity: 4 },
      ],
    })
    expect(await screen.findByText('#55')).toBeInTheDocument()
    // Cart is cleared after a cart-based quote
    expect(JSON.parse(localStorage.getItem('kzn_cart'))).toEqual([])
  })

  test('uses the product + quantity passed from the product page instead of the cart', async () => {
    const user = userEvent.setup()
    vi.mocked(api.createQuote).mockResolvedValue({ quote: { quote_id: 56 } })
    renderQuote({
      state: { items: [{ product_id: 11, name: 'Professional Staple Gun', quantity: 3 }] },
    })

    expect(screen.getByText('Professional Staple Gun')).toBeInTheDocument()
    expect(screen.queryByText('Premium Velvet Fabric')).not.toBeInTheDocument()

    await fillForm(user)
    await user.click(screen.getByRole('button', { name: /submit quote request/i }))

    expect(api.createQuote).toHaveBeenCalledWith(
      expect.objectContaining({ items: [{ product_id: 11, quantity: 3 }] })
    )
    // Cart untouched when quoting a single product
    await screen.findByText('#56')
    expect(JSON.parse(localStorage.getItem('kzn_cart'))).toHaveLength(2)
  })

  test('blocks submission until required fields are filled', async () => {
    const user = userEvent.setup()
    renderQuote()

    await user.click(screen.getByRole('button', { name: /submit quote request/i }))

    expect(screen.getByRole('alert')).toHaveTextContent(/fill in all required fields/i)
    expect(api.createQuote).not.toHaveBeenCalled()
  })

  test('requires POPIA consent before submitting', async () => {
    const user = userEvent.setup()
    renderQuote()

    await user.type(screen.getByLabelText(/full name/i), 'Thandi Customer')
    await user.type(screen.getByLabelText(/email address/i), 'thandi@example.com')
    await user.type(screen.getByLabelText(/phone number/i), '0821234567')
    await user.click(screen.getByRole('button', { name: /submit quote request/i }))

    expect(screen.getByRole('alert')).toHaveTextContent(/accept the terms/i)
    expect(api.createQuote).not.toHaveBeenCalled()
  })

  test('"Send via WhatsApp" logs the quote and opens a pre-filled wa.me deep link', async () => {
    const user = userEvent.setup()
    vi.mocked(api.createQuote).mockResolvedValue({ quote: { quote_id: 77 } })
    const popup = { opener: {}, location: { href: '' } }
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(popup)
    renderQuote()

    await fillForm(user, { email: '' }) // email optional for WhatsApp
    await user.click(screen.getByRole('button', { name: /send via whatsapp/i }))

    await waitFor(() => expect(popup.location.href).not.toBe(''))
    expect(openSpy).toHaveBeenCalledWith('', '_blank')
    expect(api.createQuote).toHaveBeenCalledWith(
      expect.objectContaining({ submission_channel: 'WhatsApp' })
    )

    const url = new URL(popup.location.href)
    expect(url.origin).toBe('https://wa.me')
    expect(url.pathname).toBe('/27721367146')
    const text = url.searchParams.get('text')
    expect(text).toContain("I'd like to request a quote")
    expect(text).toContain('Customer: Thandi Customer')
    expect(text).toContain('Phone: 0821234567')
    expect(text).toContain('- Premium Velvet Fabric (Qty: 2)')
    expect(text).toContain('- Heavy-Duty Staples - 5000 Pack (Qty: 4)')
    expect(text).toContain('Message: Bulk order for a workshop')
    expect(text).toContain('Quote ID: 77')
    expect(popup.opener).toBeNull()
  })
})

// References (Sprint 4 updates)
//
// Title: Vi | Vitest
// Author: Vitest contributors
// Date: (N/A)
// Version: vitest 5.0.3
// Availability: https://vitest.dev/api/vi.html
//
// Title: Introduction | Testing Library (user-event)
// Author: Testing Library
// Date: (N/A)
// Version: @testing-library/user-event 14.6.7
// Availability: https://testing-library.com/docs/user-event/intro
