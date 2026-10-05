import { describe, expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import OrderConfirmation from '../OrderConfirmation'
import { CartProvider, useCart } from '../../context/CartContext'

const onRender = vi.fn()
function RenderCounter() {
  useCart()
  onRender()
  return null
}

function renderAt(url) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <CartProvider>
        <RenderCounter />
        <Routes>
          <Route path="/checkout/success" element={<OrderConfirmation />} />
          <Route path="/track-order" element={<h1>Track page</h1>} />
          <Route path="/products" element={<h1>Products page</h1>} />
          <Route path="/" element={<h1>Home page</h1>} />
        </Routes>
      </CartProvider>
    </MemoryRouter>
  )
}

describe('Order confirmation (return from Yoco)', () => {
  test('empties the cart once, without re-rendering forever', async () => {
    localStorage.setItem('kzn_cart', JSON.stringify([{ product_id: 1, name: 'Velvet', price: '10', quantity: 2 }]))
    onRender.mockClear()
    renderAt('/checkout/success?order=12')

    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(JSON.parse(localStorage.getItem('kzn_cart'))).toEqual([])
    expect(onRender.mock.calls.length).toBeLessThan(10)
  })

  test.each([
    ['Track Order', 'Track page'],
    ['Continue Shopping', 'Products page'],
    ['Back to Home', 'Home page'],
  ])('"%s" opens the page straight away', async (link, heading) => {
    const user = userEvent.setup()
    renderAt('/checkout/success?order=12')
    await user.click(screen.getByRole('link', { name: link }))
    expect(await screen.findByRole('heading', { name: heading }, { timeout: 1000 })).toBeInTheDocument()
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
