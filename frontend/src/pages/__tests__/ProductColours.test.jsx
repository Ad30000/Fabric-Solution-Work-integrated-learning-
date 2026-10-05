import { beforeEach, describe, expect, test, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import ProductDetail from '../ProductDetail'
import CartPage from '../CartPage'
import QuoteRequest from '../QuoteRequest'
import { CartProvider } from '../../context/CartContext'
import { getProduct, getProducts } from '../../api/products'
import { api } from '../../api/client'

vi.mock('../../api/products', () => ({ getProduct: vi.fn(), getProducts: vi.fn() }))
vi.mock('../../api/client', () => ({ api: { createQuote: vi.fn() } }))

const velvet = {
  product_id: 1,
  name: 'Premium Velvet',
  price: '200.00',
  stock_quantity: 7,
  image_url: 'https://img/velvet.jpg',
  variants: [
    { variant_id: 10, color_name: 'Black', color_hex: '#000000', stock_quantity: 0, image_url: null },
    { variant_id: 11, color_name: 'Navy', color_hex: '#1f2a44', stock_quantity: 5, image_url: 'https://img/navy.jpg' },
    { variant_id: 12, color_name: 'Red', color_hex: '#b91c1c', stock_quantity: 2, image_url: null },
  ],
}

const storedCart = () => JSON.parse(localStorage.getItem('kzn_cart') || '[]')

function renderProduct() {
  return render(
    <MemoryRouter initialEntries={['/products/1']}>
      <CartProvider>
        <Routes>
          <Route path="/products/:id" element={<ProductDetail />} />
        </Routes>
      </CartProvider>
    </MemoryRouter>
  )
}

beforeEach(() => {
  localStorage.clear()
  vi.mocked(getProduct).mockResolvedValue(velvet)
  vi.mocked(getProducts).mockResolvedValue([velvet])
})

describe('choosing a colour on the product page', () => {
  test('starts on the first colour in stock, with its own stock and photo', async () => {
    renderProduct()
    expect(await screen.findByRole('button', { name: 'Navy' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Black (out of stock)' })).toBeInTheDocument()
    expect(screen.getByText('5 units available in Navy')).toBeInTheDocument()
    expect(screen.getByAltText('Premium Velvet in Navy')).toHaveAttribute('src', 'https://img/navy.jpg')
  })

  test('a sold-out colour cannot be added to the cart', async () => {
    const user = userEvent.setup()
    renderProduct()
    await user.click(await screen.findByRole('button', { name: 'Black (out of stock)' }))
    expect(screen.getByText('Black is out of stock - please choose another colour')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Add to Cart/ })).toBeDisabled()
  })

  test('two colours of the same fabric become two cart lines, capped at each stock', async () => {
    const user = userEvent.setup()
    renderProduct()
    await user.click(await screen.findByRole('button', { name: /Add to Cart/ })) // Navy x1
    await user.click(screen.getByRole('button', { name: 'Red' }))
    await user.click(screen.getByRole('button', { name: '+' }))
    await user.click(screen.getByRole('button', { name: '+' })) // capped at 2 for Red
    await user.click(screen.getByRole('button', { name: /Add(ed)? to Cart/ }))

    expect(storedCart()).toEqual([
      expect.objectContaining({ product_id: 1, variant_id: 11, color_name: 'Navy', quantity: 1, image_url: 'https://img/navy.jpg' }),
      expect.objectContaining({ product_id: 1, variant_id: 12, color_name: 'Red', quantity: 2, image_url: 'https://img/velvet.jpg' }),
    ])
  })
})

describe('cart with colours', () => {
  test('shows each colour and removing one keeps the other', async () => {
    const user = userEvent.setup()
    localStorage.setItem('kzn_cart', JSON.stringify([
      { product_id: 1, variant_id: 11, color_name: 'Navy', name: 'Premium Velvet', price: '200', quantity: 1, stock_quantity: 5 },
      { product_id: 1, variant_id: 12, color_name: 'Red', name: 'Premium Velvet', price: '200', quantity: 2, stock_quantity: 2 },
    ]))
    render(
      <MemoryRouter>
        <CartProvider>
          <CartPage />
        </CartProvider>
      </MemoryRouter>
    )
    expect(screen.getByText('Colour: Navy')).toBeInTheDocument()
    expect(screen.getByText('Colour: Red')).toBeInTheDocument()
    // Red is at its stock limit
    const increase = screen.getAllByRole('button', { name: 'Increase quantity' })
    expect(increase[1]).toBeDisabled()

    await user.click(screen.getAllByRole('button', { name: /Remove/ })[0])
    expect(screen.queryByText('Colour: Navy')).not.toBeInTheDocument()
    expect(storedCart()).toEqual([expect.objectContaining({ variant_id: 12, quantity: 2 })])
  })
})

describe('quote request with a colour', () => {
  test('sends the chosen colour and shows it in the list', async () => {
    const user = userEvent.setup()
    vi.mocked(api.createQuote).mockResolvedValue({ quote: { quote_id: 5 } })
    render(
      <MemoryRouter initialEntries={[{ pathname: '/quote', state: { items: [{ product_id: 1, name: 'Premium Velvet', quantity: 3, variant_id: 12, color_name: 'Red', color_hex: '#b91c1c' }] } }]}>
        <CartProvider>
          <Routes>
            <Route path="/quote" element={<QuoteRequest />} />
            <Route path="/quote/success" element={<p>done</p>} />
          </Routes>
        </CartProvider>
      </MemoryRouter>
    )
    expect(screen.getByText('Colour: Red')).toBeInTheDocument()
    await user.type(screen.getByLabelText(/Full Name/), 'Thandi')
    await user.type(screen.getByLabelText(/Email Address/), 't@example.com')
    await user.type(screen.getByLabelText(/Phone Number/), '0821234567')
    await user.click(screen.getByLabelText(/I agree to the/i))
    await user.click(screen.getByRole('button', { name: /Submit Quote Request/ }))

    expect(api.createQuote).toHaveBeenCalledWith(
      expect.objectContaining({ items: [{ product_id: 1, quantity: 3, variant_id: 12 }] })
    )
    expect(within(document.body).getByText('done')).toBeInTheDocument()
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
//
// Title: Window: localStorage property - Web APIs | MDN
// Author: MDN contributors
// Date: (N/A)
// Version: (N/A)
// Availability: https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage
