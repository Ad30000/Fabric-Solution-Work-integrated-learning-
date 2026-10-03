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

describe('Sprint 3 order tracking timeline', () => {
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
    vi.mocked(api.trackOrder).mockResolvedValue(trackedOrder(status, stage))
    renderAt('/track-order?order=12')

    const current = await screen.findByTestId(`tracking-step-${stage}`)
    expect(current).toHaveAttribute('aria-current', 'step')
    expect(within(current).getByText('Current stage')).toBeInTheDocument()

    // exactly one highlighted step
    for (let i = 0; i < 5; i += 1) {
      if (i !== stage) {
        expect(screen.getByTestId(`tracking-step-${i}`)).not.toHaveAttribute('aria-current')
      }
    }

    expect(api.trackOrder).toHaveBeenCalledWith('12')
    expect(screen.getByText(`${status} update`)).toBeInTheDocument() // history shown
  })

  test('searching by order number loads the order', async () => {
    const user = userEvent.setup()
    vi.mocked(api.trackOrder).mockResolvedValue(trackedOrder('Shipped', 2))
    renderAt('/track-order')

    await user.type(screen.getByLabelText(/order number/i), 'ORD-00012')
    await user.click(screen.getByRole('button', { name: /track/i }))

    expect(await screen.findByText('Order ORD-00012')).toBeInTheDocument()
    expect(api.trackOrder).toHaveBeenCalledWith('ORD-00012')
  })

  test('shows a friendly message when the order does not exist', async () => {
    vi.mocked(api.trackOrder).mockImplementation(() =>
      Promise.reject(Object.assign(new Error('Order not found.'), { status: 404 }))
    )
    renderAt('/track-order?order=999')

    expect(await screen.findByRole('alert')).toHaveTextContent(/order not found/i)
  })
})
