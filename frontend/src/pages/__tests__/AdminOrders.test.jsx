import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { render, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import AdminOrders from '../AdminOrders'

const ORDER = {
  order_id: 4,
  order_number: 'ORD-00004',
  created_at: '2026-11-01T08:00:00.000Z',
  customer_name: 'Thandi',
  customer_email: 'thandi@example.com',
  total_amount: 250,
  status: 'Paid',
  allowed_next: ['Shipped'],
  items: [{ item_id: 1, product_name: 'Velvet', quantity: 2, unit_price: 125 }],
}

const json = (status, body) => ({ ok: status < 400, status, json: async () => body })

function stubFetch(handler) {
  const fetchMock = vi.fn(handler)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const renderPage = () =>
  render(
    <MemoryRouter>
      <AdminOrders />
    </MemoryRouter>
  )

describe('Admin orders', () => {
  beforeEach(() => {
    vi.spyOn(window, 'alert').mockImplementation(() => {})
  })
  afterEach(() => vi.unstubAllGlobals())

  test('lists orders and only offers the next statuses the API allows', async () => {
    stubFetch(async () => json(200, { orders: [ORDER], totalPages: 1 }))
    renderPage()

    expect(await screen.findByText('ORD-00004')).toBeInTheDocument()
    const select = screen.getByDisplayValue('Change status...')
    const options = within(select).getAllByRole('option').map((o) => o.textContent)
    expect(options).toEqual(['Change status...', 'Shipped'])
  })

  test('changing the status PATCHes the order and refreshes its options', async () => {
    const user = userEvent.setup()
    const fetchMock = stubFetch(async (url, options = {}) =>
      options.method === 'PATCH'
        ? json(200, { order_id: 4, status: 'Shipped', allowed_next: ['Out for Delivery', 'Ready'] })
        : json(200, { orders: [ORDER], totalPages: 1 })
    )
    renderPage()
    await screen.findByText('ORD-00004')

    await user.selectOptions(screen.getByDisplayValue('Change status...'), 'Shipped')

    const patch = fetchMock.mock.calls.find(([, o]) => o?.method === 'PATCH')
    expect(patch[0]).toBe('/api/admin/orders/4/status')
    expect(JSON.parse(patch[1].body)).toEqual({ status: 'Shipped' })
    await waitFor(() =>
      expect(within(screen.getByDisplayValue('Change status...')).getAllByRole('option').map((o) => o.textContent)).toEqual([
        'Change status...',
        'Out for Delivery',
        'Ready',
      ])
    )
  })

  test('shows the API refusal message for an invalid change', async () => {
    const user = userEvent.setup()
    stubFetch(async (url, options = {}) =>
      options.method === 'PATCH'
        ? json(400, { message: 'Cannot transition from "Paid" to "Shipped".' })
        : json(200, { orders: [ORDER], totalPages: 1 })
    )
    renderPage()
    await screen.findByText('ORD-00004')
    await user.selectOptions(screen.getByDisplayValue('Change status...'), 'Shipped')
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith('Cannot transition from "Paid" to "Shipped".'))
  })

  test('a final status cannot be changed', async () => {
    stubFetch(async () => json(200, { orders: [{ ...ORDER, status: 'Delivered', allowed_next: [] }], totalPages: 1 }))
    renderPage()
    const select = await screen.findByDisplayValue('Delivered (final)')
    expect(select).toBeDisabled()
  })

  test('filters by status and shows an empty state', async () => {
    const user = userEvent.setup()
    const fetchMock = stubFetch(async () => json(200, { orders: [], totalPages: 1 }))
    renderPage()
    expect(await screen.findByText('No orders match your filters.')).toBeInTheDocument()

    await user.selectOptions(screen.getAllByRole('combobox')[0], 'Failed')
    await waitFor(() => expect(fetchMock.mock.calls.at(-1)[0]).toMatch(/status=Failed/))
  })

  test('shows a load error', async () => {
    stubFetch(async () => json(500, { message: 'Database unavailable' }))
    renderPage()
    expect(await screen.findByText('Database unavailable')).toBeInTheDocument()
  })
})
