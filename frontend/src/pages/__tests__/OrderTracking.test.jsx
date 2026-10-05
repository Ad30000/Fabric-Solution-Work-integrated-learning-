import { describe, expect, test, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import OrderTracking from '../OrderTracking'
import { api } from '../../api/client'

vi.mock('../../api/client', () => ({
  api: { trackOrder: vi.fn() },
}))

function trackedOrder(status, stage) {
  return {
    order_id: 12,
    order_number: 'ORD-00012',
    status,
    current_stage: stage,
    total_amount: 450,
    customer_name: 'Tracking Customer',
    delivery_address: '1 Demo Street, Durban',
    created_at: '2026-10-01T08:00:00.000Z',
    history: [
      { history_id: 1, status: 'Pending', note: 'Order placed', changed_at: '2026-10-01T08:00:00.000Z' },
      { history_id: 2, status, note: `${status} update`, changed_at: '2026-10-02T08:00:00.000Z' },
    ],
    items: [
      { item_id: 1, quantity: 1, unit_price: 450, product: { name: 'Premium Velvet Fabric', image_url: null } },
    ],
  }
}

function renderAt(url) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/track-order" element={<OrderTracking />} />
      </Routes>
    </MemoryRouter>
  )
}

async function search(user, { order = '12', email = 'customer@example.com' } = {}) {
  const orderInput = screen.getByLabelText(/order number/i)
  await user.clear(orderInput)
  if (order) await user.type(orderInput, order)
  if (email) await user.type(screen.getByLabelText(/email address/i), email)
  await user.click(screen.getByRole('button', { name: /track order/i }))
}

describe('Order tracking (order number + email)', () => {
  beforeEach(() => {
    vi.mocked(api.trackOrder).mockReset()
  })

  test.each([
    ['Pending', 0],
    ['Paid', 1],
    ['Shipped', 2],
    ['Out for Delivery', 3],
    ['Ready', 3],
    ['Delivered', 4],
    ['Collected', 4],
  ])('highlights the correct stage for %s', async (status, stage) => {
    const user = userEvent.setup()
    vi.mocked(api.trackOrder).mockResolvedValue(trackedOrder(status, stage))
    renderAt('/track-order')

    await search(user)

    const current = await screen.findByTestId(`tracking-step-${stage}`)
    expect(current).toHaveAttribute('aria-current', 'step')
    expect(within(current).getByText('Current stage')).toBeInTheDocument()
    for (let i = 0; i < 5; i += 1) {
      if (i !== stage) {
        expect(screen.getByTestId(`tracking-step-${i}`)).not.toHaveAttribute('aria-current')
      }
    }
    expect(api.trackOrder).toHaveBeenCalledWith('12', 'customer@example.com')
    expect(screen.getByText(`${status} update`)).toBeInTheDocument()
  })

  test('the order number in the link is pre-filled, but nothing loads without the email', async () => {
    const user = userEvent.setup()
    vi.mocked(api.trackOrder).mockResolvedValue(trackedOrder('Shipped', 2))
    renderAt('/track-order?order=12')

    expect(screen.getByLabelText(/order number/i)).toHaveValue('12')
    expect(api.trackOrder).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: /track order/i }))
    expect(screen.getByRole('alert')).toHaveTextContent(/email address/i)
    expect(api.trackOrder).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText(/email address/i), 'customer@example.com')
    await user.click(screen.getByRole('button', { name: /track order/i }))
    expect(await screen.findByText('Order ORD-00012')).toBeInTheDocument()
  })

  test('shows the server message when the number and email do not match', async () => {
    const user = userEvent.setup()
    vi.mocked(api.trackOrder).mockImplementation(() =>
      Promise.reject(
        Object.assign(
          new Error("We couldn't find an order with that order number and email address."),
          { status: 404 }
        )
      )
    )
    renderAt('/track-order')

    await search(user, { email: 'wrong@example.com' })

    expect(await screen.findByRole('alert')).toHaveTextContent(/couldn't find an order/i)
    expect(screen.queryByText('Tracking Customer')).not.toBeInTheDocument()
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
