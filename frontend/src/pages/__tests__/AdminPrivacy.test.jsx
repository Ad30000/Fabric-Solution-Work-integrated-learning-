import { describe, expect, test, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import AdminPrivacy from '../AdminPrivacy'
import { api } from '../../api/client'

vi.mock('../../api/client', () => ({
  api: {
    privacyRequests: vi.fn(),
    updatePrivacyRequest: vi.fn(),
    exportPrivacyData: vi.fn(),
    erasePrivacyData: vi.fn(),
  },
}))

const ACCESS = {
  request_id: 1, reference: 'PR-00001', request_type: 'access', name: 'Thandi', email: 'thandi@example.com',
  status: 'New', details: 'Order #4', created_at: '2026-11-01T08:00:00.000Z',
}
const DELETION = { ...ACCESS, request_id: 2, reference: 'PR-00002', request_type: 'deletion', details: null }

const renderPage = () =>
  render(
    <MemoryRouter>
      <AdminPrivacy />
    </MemoryRouter>
  )
const row = async (reference) =>
  (await screen.findByText((text, el) => el?.tagName === 'P' && text.startsWith(reference))).closest('li')

describe('Admin privacy requests', () => {
  beforeEach(() => {
    Object.values(api).forEach((fn) => fn.mockReset())
    vi.mocked(api.privacyRequests).mockResolvedValue({ requests: [ACCESS, DELETION] })
    URL.createObjectURL = vi.fn(() => 'blob:x')
    URL.revokeObjectURL = vi.fn()
  })
  afterEach(() => vi.restoreAllMocks())

  test('lists requests with their type and only offers erase for deletion', async () => {
    renderPage()
    const access = await row('PR-00001')
    expect(within(access).getByText(/Copy of data/)).toBeInTheDocument()
    expect(within(access).queryByRole('button', { name: /erase/i })).not.toBeInTheDocument()
    const deletion = await row('PR-00002')
    expect(within(deletion).getByRole('button', { name: /erase personal data/i })).toBeInTheDocument()
  })

  test('filters by status', async () => {
    const user = userEvent.setup()
    renderPage()
    await row('PR-00001')
    await user.selectOptions(screen.getByLabelText('Filter by status'), 'Completed')
    await waitFor(() => expect(api.privacyRequests).toHaveBeenLastCalledWith('Completed'))
  })

  test('changes a status', async () => {
    const user = userEvent.setup()
    vi.mocked(api.updatePrivacyRequest).mockResolvedValue({})
    renderPage()
    await row('PR-00001')
    await user.selectOptions(screen.getByLabelText('Status for PR-00001'), 'In progress')
    expect(api.updatePrivacyRequest).toHaveBeenCalledWith(1, 'In progress')
    expect(await screen.findByText('PR-00001 marked In progress')).toBeInTheDocument()
  })

  test('downloads a copy of the data for an access request', async () => {
    const user = userEvent.setup()
    vi.mocked(api.exportPrivacyData).mockResolvedValue({ orders: [{}, {}], quotes: [{}] })
    renderPage()
    const access = await row('PR-00001')
    await user.click(within(access).getByRole('button', { name: /download data/i }))
    expect(api.exportPrivacyData).toHaveBeenCalledWith(1)
    expect(URL.createObjectURL).toHaveBeenCalled()
    expect(await screen.findByText(/Downloaded 2 order\(s\) and 1 quote\(s\)/)).toBeInTheDocument()
  })

  test('erases only after the admin confirms', async () => {
    const user = userEvent.setup()
    const confirm = vi.spyOn(window, 'confirm')
    vi.mocked(api.erasePrivacyData).mockResolvedValue({ note: 'Removed details from 1 quote(s) and 0 order(s).' })
    renderPage()
    const deletion = await row('PR-00002')

    confirm.mockReturnValueOnce(false)
    await user.click(within(deletion).getByRole('button', { name: /erase personal data/i }))
    expect(api.erasePrivacyData).not.toHaveBeenCalled()

    confirm.mockReturnValueOnce(true)
    await user.click(within(deletion).getByRole('button', { name: /erase personal data/i }))
    expect(api.erasePrivacyData).toHaveBeenCalledWith(2)
    expect(await screen.findByText(/Removed details from 1 quote/)).toBeInTheDocument()
  })

  test('shows an error when requests cannot be loaded', async () => {
    vi.mocked(api.privacyRequests).mockImplementation(async () => {
      throw new Error('Server unavailable')
    })
    renderPage()
    expect(await screen.findByText('Server unavailable')).toBeInTheDocument()
  })
})
