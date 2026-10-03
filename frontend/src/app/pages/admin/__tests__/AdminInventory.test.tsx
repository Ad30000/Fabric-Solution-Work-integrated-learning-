import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { AdminInventory } from '../AdminInventory';
import { api } from '../../../api/client';
import { useApp } from '../../../contexts/AppContext';

vi.mock('../../../api/client', () => ({
  api: {
    inventory: vi.fn(),
    adjustInventory: vi.fn(),
    inventoryAudit: vi.fn(),
  },
}));

vi.mock('../../../contexts/AppContext', () => ({
  useApp: vi.fn(),
}));

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

const mockedApi = vi.mocked(api);
const mockedUseApp = vi.mocked(useApp);

const standardProduct = {
  product_id: 1,
  name: 'Standard Bolt',
  stock_quantity: 5,
  Category: { name: 'Fasteners' },
};
const zeroProduct = {
  product_id: 2,
  name: 'Empty Fabric Roll',
  stock_quantity: 0,
  Category: { name: 'Fabric' },
};

describe('AdminInventory', () => {
  const refreshProducts = vi.fn();

  beforeEach(() => {
    refreshProducts.mockReset();
    refreshProducts.mockResolvedValue(undefined);
    mockedUseApp.mockReturnValue({ refreshProducts } as any);
    mockedApi.inventory.mockReset();
    mockedApi.adjustInventory.mockReset();
    mockedApi.inventoryAudit.mockReset();
    mockedApi.adjustInventory.mockResolvedValue({} as any);
    mockedApi.inventoryAudit.mockResolvedValue({ adjustments: [] });
  });

  test('shows the zero-stock visual flag only for products with zero stock', async () => {
    mockedApi.inventory.mockResolvedValue({ products: [standardProduct, zeroProduct] });

    render(<AdminInventory />);
    await screen.findByText('Standard Bolt');

    const zeroCard = screen.getByText('Empty Fabric Roll').closest('[data-slot="card"]') as HTMLElement;
    const standardCard = screen.getByText('Standard Bolt').closest('[data-slot="card"]') as HTMLElement;

    expect(within(zeroCard).getByText('Out of Stock')).toBeInTheDocument();
    expect(within(zeroCard).getByText('0')).toBeInTheDocument();
    expect(within(standardCard).queryByText('Out of Stock')).not.toBeInTheDocument();
    expect(within(standardCard).getByText('Low Stock')).toBeInTheDocument();
  });

  test('submits a manual adjustment and refreshes the UI with the new stock quantity', async () => {
    const user = userEvent.setup();
    mockedApi.inventory
      .mockResolvedValueOnce({ products: [standardProduct] })
      .mockResolvedValueOnce({
        products: [{ ...standardProduct, stock_quantity: 12 }],
      });

    render(<AdminInventory />);
    await screen.findByText('Standard Bolt');

    const card = screen.getByText('Standard Bolt').closest('[data-slot="card"]') as HTMLElement;
    expect(within(card).getByText('5')).toBeInTheDocument();
    await user.click(within(card).getByRole('button', { name: /adjust stock/i }));

    const quantity = await screen.findByLabelText('New Stock Quantity');
    await user.clear(quantity);
    await user.type(quantity, '12');
    await user.type(screen.getByLabelText('Reason for Adjustment'), 'New shipment received');
    await user.click(screen.getByRole('button', { name: /save adjustment/i }));

    await waitFor(() => {
      expect(mockedApi.adjustInventory).toHaveBeenCalledWith(1, 12, 'New shipment received');
    });
    await waitFor(() => {
      const updatedCard = screen.getByText('Standard Bolt').closest('[data-slot="card"]') as HTMLElement;
      expect(within(updatedCard).getByText('12')).toBeInTheDocument();
    });
    expect(refreshProducts).toHaveBeenCalledTimes(1);
  });
});
