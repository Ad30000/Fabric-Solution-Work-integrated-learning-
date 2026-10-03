import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { OrderTrackingPage } from '../OrderTrackingPage';
import { api } from '../../api/client';
import { useApp } from '../../contexts/AppContext';

vi.mock('../../api/client', () => ({
  api: {
    trackOrder: vi.fn(),
  },
}));

vi.mock('../../contexts/AppContext', () => ({
  useApp: vi.fn(),
}));

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
  },
}));

const mockedApi = vi.mocked(api);
const mockedUseApp = vi.mocked(useApp);

describe('OrderTrackingPage timeline', () => {
  beforeEach(() => {
    mockedUseApp.mockReturnValue({
      orders: [],
      markOrderPaid: vi.fn(),
    } as any);
  });

  test.each([
    ['Pending', 0, 'Pending'],
    ['Paid', 1, 'Paid'],
    ['Shipped', 2, 'Shipped'],
    ['Out for Delivery', 3, 'Out for Delivery / Ready'],
    ['Delivered', 4, 'Delivered / Collected'],
  ])('highlights the current timeline stage for %s', async (status, stage, expectedLabel) => {
    const user = userEvent.setup();
    mockedApi.trackOrder.mockResolvedValueOnce({
      order_id: 1000 + stage,
      status,
      current_stage: stage,
      total_amount: '300.00',
      customer_name: 'Tracking Customer',
      customer_contact: 'tracking@example.com',
      delivery_address: 'Durban',
      created_at: '2026-10-01T09:00:00.000Z',
      history: [
        {
          history_id: stage + 1,
          status,
          note: `${status} update`,
          changed_at: '2026-10-03T08:00:00.000Z',
        },
      ],
      items: [],
    });

    render(
      <MemoryRouter initialEntries={['/track']}>
        <OrderTrackingPage />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText('Order ID'), String(1000 + stage));
    await user.click(screen.getByRole('button', { name: /search/i }));

    await screen.findByText(`Order ${1000 + stage}`);
    expect(mockedApi.trackOrder).toHaveBeenCalledWith(String(1000 + stage));

    const currentMarker = screen.getByText('Current stage');
    const currentStage = currentMarker.parentElement;
    expect(currentStage).not.toBeNull();
    expect(within(currentStage as HTMLElement).getByText(expectedLabel)).toBeInTheDocument();
    expect(currentStage?.firstElementChild).toHaveClass('ring-4');
    expect(screen.getByText(`${status} update`)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(status, { selector: 'span' })).toBeInTheDocument();
    });
  });
});
