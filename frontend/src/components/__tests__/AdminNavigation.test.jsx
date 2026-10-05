import { describe, expect, test, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import AdminLayout from '../AdminLayout'
import Header from '../Header'
import { CartProvider } from '../../context/CartContext'

const auth = {
  isAuthenticated: true,
  adminUser: { email: 'admin@kznfasteners.local' },
  logout: vi.fn().mockResolvedValue(undefined),
}
vi.mock('../../context/AdminAuthContext', () => ({ useAdminAuth: () => auth }))

describe('Admin mobile menu', () => {
  test('the hamburger opens every admin page link, and a link closes it', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/admin/quotes']}>
        <Routes>
          <Route path="/admin/*" element={<AdminLayout><p>content</p></AdminLayout>} />
        </Routes>
      </MemoryRouter>
    )

    await user.click(screen.getByRole('button', { name: 'Open admin menu' }))
    const menu = screen.getByRole('dialog', { name: 'Admin menu' })
    for (const label of ['Dashboard', 'Products', 'Orders', 'Quotes', 'Inventory', 'Payments']) {
      expect(within(menu).getByRole('link', { name: label })).toBeInTheDocument()
    }
    expect(within(menu).getByRole('button', { name: 'Logout' })).toBeInTheDocument()

    await user.click(within(menu).getByRole('link', { name: 'Orders' }))
    expect(screen.queryByRole('dialog', { name: 'Admin menu' })).not.toBeInTheDocument()
  })

  test('Escape closes the menu', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <AdminLayout><p>content</p></AdminLayout>
      </MemoryRouter>
    )
    await user.click(screen.getByRole('button', { name: 'Open admin menu' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Admin menu' })).not.toBeInTheDocument()
  })
})

describe('Store header when an admin is signed in', () => {
  test('shows a Dashboard link and a working Logout', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <CartProvider>
          <Header />
        </CartProvider>
      </MemoryRouter>
    )

    expect(screen.getByText(/Signed in as admin/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /^Dashboard$/ })).toHaveAttribute('href', '/admin/dashboard')
    await user.click(screen.getByRole('button', { name: 'Logout' }))
    expect(auth.logout).toHaveBeenCalled()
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
