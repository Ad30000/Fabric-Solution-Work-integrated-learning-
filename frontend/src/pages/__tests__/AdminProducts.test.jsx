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
})
