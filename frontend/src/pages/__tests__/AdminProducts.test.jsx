import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import AdminProducts from '../AdminProducts'

vi.mock('../../context/AdminAuthContext', () => ({ useAdminAuth: () => ({ isAuthenticated: true }) }))

const json = (body, status = 200) => new Response(JSON.stringify(body), { status })

describe('Admin product form', () => {
  let saved
  beforeEach(() => {
    saved = null
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:preview')
    globalThis.URL.revokeObjectURL = vi.fn()
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, options = {}) => {
      if (url === '/api/categories') return json([{ category_id: 3, name: 'Genuine Leather' }])
      if (url === '/api/products' && options.method === 'POST') {
        saved = options.body
        return json({ product_id: 1 }, 201)
      }
      return json([])
    })
  })
  afterEach(() => vi.restoreAllMocks())

  test('uploads the chosen photo with the product and its real category', async () => {
    const user = userEvent.setup()
    const { container } = render(
      <MemoryRouter>
        <AdminProducts />
      </MemoryRouter>
    )

    await user.click(await screen.findByRole('button', { name: /Add Product/ }))
    const [nameInput] = container.querySelectorAll('form input[type="text"]')
    await user.type(nameInput, 'Black Leather Hide')
    await user.selectOptions(await screen.findByLabelText('Category'), await screen.findByRole('option', { name: 'Genuine Leather' }))
    await user.type(container.querySelector('form textarea'), 'Soft full-grain hide')
    const priceInput = container.querySelector('form input[step="0.01"]')
    await user.clear(priceInput)
    await user.type(priceInput, '450')

    const photo = new File(['img'], 'hide.png', { type: 'image/png' })
    await user.upload(screen.getByLabelText('Upload product photo'), photo)
    expect(screen.getByAltText('Product preview')).toHaveAttribute('src', 'blob:preview')

    await user.click(screen.getAllByRole('button', { name: 'Add Product' }).at(-1))

    expect(saved).toBeInstanceOf(FormData)
    expect(saved.get('image')).toBe(photo)
    expect(saved.get('category_id')).toBe('3')
    expect(saved.get('price')).toBe('450')
    expect(saved.get('on_sale')).toBe('false')
  })

  test('refuses files that are not images', async () => {
    const user = userEvent.setup({ applyAccept: false })
    render(
      <MemoryRouter>
        <AdminProducts />
      </MemoryRouter>
    )
    await user.click(await screen.findByRole('button', { name: /Add Product/ }))
    await user.upload(screen.getByLabelText('Upload product photo'), new File(['x'], 'a.pdf', { type: 'application/pdf' }))
    expect(screen.getByText(/JPG, PNG or WebP image/)).toBeInTheDocument()
  })

  test('colours are sent with their own stock and photo, and the total stock follows them', async () => {
    const user = userEvent.setup()
    const { container } = render(
      <MemoryRouter>
        <AdminProducts />
      </MemoryRouter>
    )
    await user.click(await screen.findByRole('button', { name: /Add Product/ }))
    const [nameInput] = container.querySelectorAll('form input[type="text"]')
    await user.type(nameInput, 'Velvet')
    await user.selectOptions(await screen.findByLabelText('Category'), await screen.findByRole('option', { name: 'Genuine Leather' }))
    await user.type(container.querySelector('form textarea'), 'Soft velvet')
    const priceInput = container.querySelector('form input[step="0.01"]')
    await user.clear(priceInput)
    await user.type(priceInput, '200')

    await user.click(screen.getByRole('button', { name: '+ Add colour' }))
    await user.type(screen.getByLabelText('Colour name 1'), 'Navy')
    await user.clear(screen.getByLabelText('Stock for colour 1'))
    await user.type(screen.getByLabelText('Stock for colour 1'), '5')
    const navyPhoto = new File(['n'], 'navy.png', { type: 'image/png' })
    await user.upload(screen.getByLabelText('Photo for colour 1'), navyPhoto)

    await user.click(screen.getByRole('button', { name: '+ Add colour' }))
    await user.type(screen.getByLabelText('Colour name 2'), 'Red')
    await user.clear(screen.getByLabelText('Stock for colour 2'))
    await user.type(screen.getByLabelText('Stock for colour 2'), '3')

    // The product stock is now the total of the colours
    expect(screen.getByLabelText('Stock Quantity')).toBeDisabled()
    expect(screen.getByLabelText('Stock Quantity')).toHaveValue(8)

    await user.click(screen.getAllByRole('button', { name: 'Add Product' }).at(-1))

    expect(saved.get('stock_quantity')).toBe('8')
    expect(JSON.parse(saved.get('variants'))).toEqual([
      expect.objectContaining({ color_name: 'Navy', stock_quantity: 5, upload: '0' }),
      expect.objectContaining({ color_name: 'Red', stock_quantity: 3, upload: null }),
    ])
    expect(saved.get('variant_image_0')).toBe(navyPhoto)
  })

  test('two colours with the same name are refused', async () => {
    const user = userEvent.setup()
    const { container } = render(
      <MemoryRouter>
        <AdminProducts />
      </MemoryRouter>
    )
    await user.click(await screen.findByRole('button', { name: /Add Product/ }))
    const [nameInput] = container.querySelectorAll('form input[type="text"]')
    await user.type(nameInput, 'Velvet')
    await user.selectOptions(await screen.findByLabelText('Category'), await screen.findByRole('option', { name: 'Genuine Leather' }))
    await user.type(container.querySelector('form textarea'), 'Soft velvet')
    await user.type(container.querySelector('form input[step="0.01"]'), '5')
    await user.click(screen.getByRole('button', { name: '+ Add colour' }))
    await user.type(screen.getByLabelText('Colour name 1'), 'Red')
    await user.click(screen.getByRole('button', { name: '+ Add colour' }))
    await user.type(screen.getByLabelText('Colour name 2'), 'red')
    await user.click(screen.getAllByRole('button', { name: 'Add Product' }).at(-1))
    expect(screen.getByText('Two colours have the same name.')).toBeInTheDocument()
    expect(saved).toBeNull()
  })

  test('if the session expired, the form stays open with a clear message', async () => {
    const user = userEvent.setup()
    vi.mocked(globalThis.fetch).mockImplementation(async (url, options = {}) => {
      if (url === '/api/categories') return json([{ category_id: 3, name: 'Genuine Leather' }])
      if (options.method === 'POST') return json({ message: 'Authentication required' }, 401)
      return json([])
    })
    const { container } = render(
      <MemoryRouter>
        <AdminProducts />
      </MemoryRouter>
    )
    await user.click(await screen.findByRole('button', { name: /Add Product/ }))
    const [nameInput] = container.querySelectorAll('form input[type="text"]')
    await user.type(nameInput, 'Velvet')
    await user.selectOptions(await screen.findByLabelText('Category'), await screen.findByRole('option', { name: 'Genuine Leather' }))
    await user.type(container.querySelector('form textarea'), 'Soft velvet')
    await user.type(container.querySelector('form input[step="0.01"]'), '5')
    await user.click(screen.getAllByRole('button', { name: 'Add Product' }).at(-1))

    expect(await screen.findByText(/Your admin session has expired/)).toBeInTheDocument()
    expect(nameInput).toHaveValue('Velvet') // nothing lost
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
// Title: FormData - Web APIs | MDN
// Author: MDN contributors
// Date: (N/A)
// Version: (N/A)
// Availability: https://developer.mozilla.org/en-US/docs/Web/API/FormData
