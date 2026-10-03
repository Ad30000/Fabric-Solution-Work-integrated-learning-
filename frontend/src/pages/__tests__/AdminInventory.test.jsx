import { describe, expect, test, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import AdminInventory from '../AdminInventory'
import { api } from '../../api/client'

vi.mock('../../api/client', () => ({
  api: {
    inventory: vi.fn(),
    adjustInventory: vi.fn(),
    inventoryAudit: vi.fn(),
  },
}))

const SHEARS = { product_id: 13, name: 'Fabric Cutting Shears', stock_quantity: 0, Category: { name: 'Upholstery Tools' } }
const VELVET = { product_id: 1, name: 'Premium Velvet Fabric', stock_quantity: 5, Category: { name: 'Fabrics' } }

const renderPage = () =>
  render(
    <MemoryRouter>
      <AdminInventory />
    </MemoryRouter>
  )

describe('Sprint 3 admin inventory screen', () => {
  beforeEach(() => {
    Object.values(api).forEach((fn) => fn.mockReset())
  })

  test('flags only zero-stock products as Out of Stock', async () => {
    vi.mocked(api.inventory).mockResolvedValue({ products: [SHEARS, VELVET] })
    renderPage()

    const shears = await screen.findByTestId('inventory-card-13')
    const velvet = screen.getByTestId('inventory-card-1')
    expect(within(shears).getByText(/out of stock/i)).toBeInTheDocument()
    expect(within(velvet).queryByText(/out of stock/i)).not.toBeInTheDocument()
    expect(within(velvet).getByText(/low stock/i)).toBeInTheDocument()
  })

  test('manual adjustment sends qty + reason and the refreshed stock is shown', async () => {
    const user = userEvent.setup()
    vi.mocked(api.inventory)
      .mockResolvedValueOnce({ products: [SHEARS, VELVET] })
      .mockResolvedValueOnce({ products: [SHEARS, { ...VELVET, stock_quantity: 12 }] })
    vi.mocked(api.adjustInventory).mockResolvedValue({ adjustment: { adjustment_id: 1 } })
    renderPage()

    const velvet = await screen.findByTestId('inventory-card-1')
    expect(screen.getByTestId('stock-1')).toHaveTextContent('5')
    await user.click(within(velvet).getByRole('button', { name: /adjust stock/i }))

    const qty = screen.getByLabelText(/new stock quantity/i)
    await user.clear(qty)
    await user.type(qty, '12')
    await user.type(screen.getByLabelText(/reason/i), 'New shipment received')
    await user.click(screen.getByRole('button', { name: /save adjustment/i }))

    expect(api.adjustInventory).toHaveBeenCalledWith(1, 12, 'New shipment received')
    expect(await screen.findByText(/updated to 12/i)).toBeInTheDocument()
    expect(screen.getByTestId('stock-1')).toHaveTextContent('12')
  })

  test('requires a reason before saving', async () => {
    const user = userEvent.setup()
    vi.mocked(api.inventory).mockResolvedValue({ products: [VELVET] })
    renderPage()

    await user.click(await screen.findByRole('button', { name: /adjust stock/i }))
    await user.click(screen.getByRole('button', { name: /save adjustment/i }))

    expect(screen.getByRole('alert')).toHaveTextContent(/reason/i)
    expect(api.adjustInventory).not.toHaveBeenCalled()
  })
})
