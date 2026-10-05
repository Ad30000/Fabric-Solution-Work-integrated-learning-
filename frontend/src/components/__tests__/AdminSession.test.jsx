import { afterEach, describe, expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import AdminLayout from '../AdminLayout'
import AdminLogin from '../../pages/AdminLogin'

const auth = { isAuthenticated: false, isLoading: false, checkSession: vi.fn() }
vi.mock('../../context/AdminAuthContext', () => ({ useAdminAuth: () => auth }))

afterEach(() => {
  auth.isAuthenticated = false
  auth.isLoading = false
  vi.restoreAllMocks()
})

function renderAt(url) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/products" element={<AdminLayout><h1>Products page</h1></AdminLayout>} />
      </Routes>
    </MemoryRouter>
  )
}

describe('admin session expiry', () => {
  test('an expired session goes to login with a clear message', () => {
    renderAt('/admin/products')
    expect(screen.queryByRole('heading', { name: 'Products page' })).not.toBeInTheDocument()
    expect(screen.getByText(/Your admin session has ended/)).toBeInTheDocument()
  })

  test('while the session is still being checked, nothing redirects', () => {
    auth.isLoading = true
    renderAt('/admin/products')
    expect(screen.getByRole('heading', { name: 'Products page' })).toBeInTheDocument()
  })

  test('after logging in again, the admin returns to the page they were on', async () => {
    const user = userEvent.setup()
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 200 }))
    auth.checkSession.mockImplementation(async () => {
      auth.isAuthenticated = true
      return true
    })
    renderAt('/admin/products')

    await user.type(screen.getByLabelText('Email'), 'admin@example.com')
    await user.type(screen.getByLabelText('Password'), 'correct-horse')
    await user.click(screen.getByRole('button', { name: /log ?in|sign in/i }))

    expect(await screen.findByRole('heading', { name: 'Products page' })).toBeInTheDocument()
  })
})
