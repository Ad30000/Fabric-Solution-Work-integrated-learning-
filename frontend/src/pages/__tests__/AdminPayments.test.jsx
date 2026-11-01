import { beforeEach, describe, expect, test, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import AdminPayments from '../AdminPayments'
import { api } from '../../api/client'

vi.mock('../../api/client', () => ({ api: { payments: vi.fn() } }))

const DATA = {
  summary: { total_records: 2, reconciled: 1, mismatches: 1 },
  records: [
    { yoco_payment_id: 'p_ok', order_id: 1, payment_amount: '100.00', order_amount: '100.00', payment_status: 'Paid', order_status: 'Paid', mismatch: false, issues: [] },
    { yoco_payment_id: 'p_bad', order_id: 2, payment_amount: '90.00', order_amount: '100.00', payment_status: 'Paid', order_status: 'Pending', mismatch: true, issues: ['Amount differs'] },
  ],
}

const renderPage = () =>
  render(
    <MemoryRouter>
      <AdminPayments />
    </MemoryRouter>
  )

describe('Admin payment reconciliation', () => {
  beforeEach(() => vi.mocked(api.payments).mockReset())

  test('shows the summary and flags mismatches', async () => {
    vi.mocked(api.payments).mockResolvedValue(DATA)
    renderPage()

    const bad = (await screen.findByText('p_bad')).closest('tr')
    expect(within(bad).getByText('Mismatch')).toBeInTheDocument()
    expect(within(bad).getByText(/Amount differs/)).toBeInTheDocument()
    expect(within(screen.getByText('p_ok').closest('tr')).getByText('Matched')).toBeInTheDocument()
    expect(within(bad).getByText('ORD-00002')).toBeInTheDocument()
  })

  test('can show mismatches only', async () => {
    const user = userEvent.setup()
    vi.mocked(api.payments).mockResolvedValue(DATA)
    renderPage()
    await screen.findByText('p_ok')
    await user.click(screen.getByLabelText('Show mismatches only'))
    expect(screen.queryByText('p_ok')).not.toBeInTheDocument()
    expect(screen.getByText('p_bad')).toBeInTheDocument()
  })

  test('shows an empty state', async () => {
    vi.mocked(api.payments).mockResolvedValue({ summary: DATA.summary, records: [] })
    renderPage()
    expect(await screen.findByText('No payment records available.')).toBeInTheDocument()
  })
})
