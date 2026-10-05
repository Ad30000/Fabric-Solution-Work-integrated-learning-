import { afterEach, describe, expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import AdminLogin from '../AdminLogin'

const auth = { isAuthenticated: false, isLoading: false, checkSession: vi.fn() }
vi.mock('../../context/AdminAuthContext', () => ({ useAdminAuth: () => auth }))

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/admin/login']}>
      <Routes>
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/dashboard" element={<h1>Dashboard page</h1>} />
      </Routes>
    </MemoryRouter>
  )
}

afterEach(() => {
  auth.isAuthenticated = false
  vi.restoreAllMocks()
})

describe('Admin login', () => {
  test('an admin who is already signed in goes straight to the dashboard', () => {
    auth.isAuthenticated = true
    renderLogin()
    expect(screen.getByRole('heading', { name: 'Dashboard page' })).toBeInTheDocument()
  })

  test('a successful login refreshes the shared session before opening the dashboard', async () => {
    const user = userEvent.setup()
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ message: 'Login successful' }), { status: 200 })
    )
    renderLogin()
    expect(screen.getByRole('img', { name: /KZN Fasteners logo/i })).toBeInTheDocument()

    await user.type(screen.getByLabelText('Email'), 'admin@example.com')
    await user.type(screen.getByLabelText('Password'), 'correct-horse')
    await user.click(screen.getByRole('button', { name: /log ?in|sign in/i }))

    expect(auth.checkSession).toHaveBeenCalled()
    expect(await screen.findByRole('heading', { name: 'Dashboard page' })).toBeInTheDocument()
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
