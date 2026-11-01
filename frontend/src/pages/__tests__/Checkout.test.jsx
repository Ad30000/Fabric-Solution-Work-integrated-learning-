import { beforeEach, describe, expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Checkout from '../Checkout'
import { CartProvider } from '../../context/CartContext'
import { apiFetch } from '../../lib/api'

vi.mock('../../lib/api', () => ({ apiFetch: vi.fn() }))

describe('Checkout POPIA consent', () => {
  beforeEach(() => {
    vi.mocked(apiFetch).mockReset()
    localStorage.setItem(
      'kzn_cart',
      JSON.stringify([{ product_id: 1, name: 'Premium Velvet Fabric', price: '299.99', quantity: 1 }])
    )
  })

  test('the order is not sent until the customer consents', async () => {
    const user = userEvent.setup()
    vi.mocked(apiFetch).mockResolvedValue({ redirectUrl: '#paid' })
    render(
      <MemoryRouter>
        <CartProvider>
          <Checkout />
        </CartProvider>
      </MemoryRouter>
    )

    await user.type(screen.getByPlaceholderText('John Doe'), 'Thandi Customer')
    await user.type(screen.getByPlaceholderText('john@example.com'), 'thandi@example.com')
    await user.type(screen.getByPlaceholderText('+27 72 000 0000'), '0821234567')
    await user.type(screen.getByPlaceholderText(/123 Main Street/), '1 Test Road, Durban')

    const consent = screen.getByLabelText(/I agree to the/i)
    expect(consent).toBeRequired()

    await user.click(screen.getByRole('button', { name: 'Pay Now' }))
    expect(apiFetch).not.toHaveBeenCalled()

    await user.click(consent)
    await user.click(screen.getByRole('button', { name: 'Pay Now' }))
    expect(apiFetch).toHaveBeenCalledWith('/api/orders', expect.objectContaining({ method: 'POST' }))
    // the consent is sent so the server can record it with the order
    const body = JSON.parse(vi.mocked(apiFetch).mock.calls[0][1].body)
    expect(body.popia_consent).toBe(true)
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
